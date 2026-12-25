/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AppProvider, useColorMode } from "providers/app-provider";
import { TasksView } from "pages/Home/TasksView";
import { TasklistsView } from "pages/Home/TasklistsView";
import { ProjectService, TaskService } from "services";

jest.mock("services", () => ({
  AuthService: {
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  },
  TokenService: {
    getLocalAccessToken: jest.fn(() => null),
    getUser: jest.fn(() => null),
    setAccessToken: jest.fn(),
    setRefreshToken: jest.fn(),
    setUser: jest.fn(),
  },
  ProjectService: {
    getProject: jest.fn(),
  },
  TaskService: {
    getTasksByTasklistId: jest.fn(),
  },
  TasklistService: {
    createTasklist: jest.fn(),
    deleteTasklist: jest.fn(),
  },
}));

const STORAGE_KEY = "todos-color-mode";

type MediaController = {
  setDark: (dark: boolean) => void;
};

function installMatchMedia(initialDark: boolean): MediaController {
  let dark = initialDark;
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const mediaQueryList = {
    get matches() {
      return dark;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addListener: (listener: (event: { matches: boolean }) => void) => {
      listeners.add(listener);
    },
    removeListener: (listener: (event: { matches: boolean }) => void) => {
      listeners.delete(listener);
    },
    addEventListener: (
      _type: string,
      listener: (event: { matches: boolean }) => void
    ) => {
      listeners.add(listener);
    },
    removeEventListener: (
      _type: string,
      listener: (event: { matches: boolean }) => void
    ) => {
      listeners.delete(listener);
    },
    dispatchEvent: () => true,
  };

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: jest.fn().mockImplementation(() => mediaQueryList),
  });

  return {
    setDark: (next: boolean) => {
      dark = next;
      listeners.forEach((listener) => listener({ matches: next }));
    },
  };
}

function removeMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: undefined,
  });
}

const ModeProbe = () => {
  const { mode, toggleColorMode } = useColorMode();
  return (
    <div>
      <span data-testid="color-mode">{mode}</span>
      <button type="button" onClick={toggleColorMode}>
        toggle theme
      </button>
    </div>
  );
};

const renderWithProvider = (ui: React.ReactElement, path: string, route: string) =>
  render(
    <AppProvider>
      <MemoryRouter initialEntries={[path]}>
        <ModeProbe />
        <Routes>
          <Route path={route} element={ui} />
        </Routes>
      </MemoryRouter>
    </AppProvider>
  );

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(console, "log").mockImplementation(() => {});
  (ProjectService.getProject as jest.Mock).mockResolvedValue({
    data: {
      id: 1,
      name: "Project",
      task_lists: [
        {
          id: 7,
          name: "Inbox",
          project_id: 1,
          tasks: [
            {
              id: 11,
              title: "Existing task",
              description: "Existing description",
              task_list_id: 7,
              task_status_id: 0,
            },
          ],
        },
      ],
    },
  });
  (TaskService.getTasksByTasklistId as jest.Mock).mockResolvedValue({
    data: [],
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("color mode preference", () => {
  it("starts in dark mode on a first visit when the OS prefers dark", () => {
    installMatchMedia(true);
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("starts in light mode on a first visit when the OS prefers light", () => {
    installMatchMedia(false);
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");
  });

  it("follows later OS preference changes until the user picks a mode", () => {
    const media = installMatchMedia(false);
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");

    act(() => {
      media.setDark(true);
    });
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("persists an explicit toggle and keeps it over later OS changes", () => {
    const media = installMatchMedia(true);
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");

    fireEvent.click(screen.getByRole("button", { name: "toggle theme" }));
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("light");

    act(() => {
      media.setDark(false);
    });
    act(() => {
      media.setDark(true);
    });
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");
  });

  it("uses a saved preference instead of the OS preference", () => {
    installMatchMedia(true);
    localStorage.setItem(STORAGE_KEY, "light");
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");
  });

  it("does not crash when matchMedia is unavailable", () => {
    removeMatchMedia();
    render(
      <AppProvider>
        <ModeProbe />
      </AppProvider>
    );
    expect(screen.getByTestId("color-mode")).toHaveTextContent("light");
  });
});

describe("theme toggle keeps unsaved drafts", () => {
  it("keeps an unsaved task name in TasksView", async () => {
    installMatchMedia(false);
    renderWithProvider(<TasksView />, "/tasklist/7", "/tasklist/:tasklistId");

    const input = await screen.findByPlaceholderText("Input task name");
    fireEvent.change(input, { target: { value: "draft task" } });
    expect(input).toHaveValue("draft task");

    fireEvent.click(screen.getByRole("button", { name: "toggle theme" }));
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
    expect(screen.getByPlaceholderText("Input task name")).toHaveValue(
      "draft task"
    );
  });

  it("keeps an unsaved task-list name and an open task edit in TasklistsView", async () => {
    installMatchMedia(false);
    renderWithProvider(
      <TasklistsView />,
      "/project/1",
      "/project/:projectId"
    );

    const listName = await screen.findByLabelText("Input tasklist name");
    fireEvent.change(listName, { target: { value: "draft list" } });

    await screen.findByText("Existing task");
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const editName = await screen.findByLabelText("Input name");
    fireEvent.change(editName, { target: { value: "edited task" } });

    fireEvent.click(screen.getByRole("button", { name: "toggle theme" }));
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");

    expect(screen.getByLabelText("Input tasklist name")).toHaveValue(
      "draft list"
    );
    expect(screen.getByLabelText("Input name")).toHaveValue("edited task");
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    });
  });
});
