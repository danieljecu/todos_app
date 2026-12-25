/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AppProvider, useColorMode } from "providers/app-provider";
import { Home } from "pages/Home/Workspace";
import { Login } from "pages/Login";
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
    handleLogout: jest.fn(),
  },
  ProjectService: {
    getProjects: jest.fn(),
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
  (ProjectService.getProjects as jest.Mock).mockResolvedValue({
    data: [{ id: 1, name: "Project" }],
  });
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
    data: [{
      id: 11,
      title: "Existing task",
      description: "Existing description",
      task_list_id: 7,
      task_status_id: 0,
    }],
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
    expect(document.documentElement).toHaveAttribute("data-color-mode", "dark");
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

  it("keeps the session preference when storage is unavailable", () => {
    installMatchMedia(false);
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    render(<AppProvider><ModeProbe /></AppProvider>);
    fireEvent.click(screen.getByRole("button", { name: "toggle theme" }));
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
  });
});

describe("theme toggle keeps unsaved drafts", () => {
  it("keeps new project, list, and task drafts in the workspace", async () => {
    installMatchMedia(false);
    renderWithProvider(<Home />, "/project/1/list/7", "/project/:projectId/list/:listId");

    const project = screen.getByLabelText("New project");
    const list = await screen.findByLabelText("New list");
    const task = await screen.findByLabelText(/Task title/);
    fireEvent.change(project, { target: { value: "draft project" } });
    fireEvent.change(list, { target: { value: "draft list" } });
    fireEvent.change(task, { target: { value: "draft task" } });

    fireEvent.click(screen.getByRole("button", { name: "toggle dark mode" }));
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
    expect(screen.getByLabelText("New project")).toHaveValue("draft project");
    expect(screen.getByLabelText("New list")).toHaveValue("draft list");
    expect(screen.getByLabelText(/Task title/)).toHaveValue("draft task");
  });

  it("keeps an open task edit in the workspace", async () => {
    const media = installMatchMedia(false);
    renderWithProvider(<Home />, "/project/1/list/7", "/project/:projectId/list/:listId");

    fireEvent.click(await screen.findByRole("button", { name: "Edit Existing task" }));
    const editName = await screen.findByLabelText("Title");
    fireEvent.change(editName, { target: { value: "edited task" } });

    act(() => {
      media.setDark(true);
    });
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
    expect(screen.getByLabelText("Title")).toHaveValue("edited task");
    expect(screen.getByRole("button", { name: "Save task" })).toBeInTheDocument();
  });

  it("keeps login input when the login toggle is used", () => {
    installMatchMedia(false);
    renderWithProvider(<Login />, "/", "/");
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "draft@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "toggle dark mode" }));
    expect(screen.getByLabelText(/email/i)).toHaveValue("draft@example.com");
    expect(screen.getByTestId("color-mode")).toHaveTextContent("dark");
  });
});
