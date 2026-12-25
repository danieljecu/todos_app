import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "providers/app-provider";
import { Home } from "pages/Home/Workspace";
import { ProjectService, TaskService } from "services";
import ProtectedRouter from "routers/protected.router";

jest.mock("services", () => ({
  AuthService: {
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  },
  TokenService: {
    getLocalAccessToken: jest.fn(() => "token"),
    getUser: jest.fn(() => ({ id: 1, email: "daniel@u.com" })),
    setAccessToken: jest.fn(),
    setRefreshToken: jest.fn(),
    setUser: jest.fn(),
    handleLogout: jest.fn(),
  },
  ProjectService: {
    getProjects: jest.fn(),
    getProject: jest.fn(),
    createProject: jest.fn(),
  },
  TaskService: {
    getTasksByTasklistId: jest.fn(),
    createTask: jest.fn(),
    updateTaskById: jest.fn(),
  },
  TasklistService: {
    createTasklist: jest.fn(),
    deleteTasklist: jest.fn(),
  },
}));

const projectOne = {
  id: 1,
  name: "Project",
  task_lists: [
    { id: 7, name: "Inbox", project_id: 1, tasks: [] },
    { id: 8, name: "Later", project_id: 1, tasks: [] },
  ],
};

const inboxTask = {
  id: 11,
  title: "Existing task",
  description: "Existing description",
  task_list_id: 7,
  task_status_id: 0,
};

function renderWorkspace(path: string) {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Home />}>
            <Route path="/" element={<></>} />
            <Route path="/project/:projectId" element={<></>} />
            <Route path="/project/:projectId/list/:listId" element={<></>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  (ProjectService.getProjects as jest.Mock).mockResolvedValue({
    data: [{ id: 1, name: "Project" }],
  });
  (ProjectService.getProject as jest.Mock).mockResolvedValue({ data: projectOne });
  (TaskService.getTasksByTasklistId as jest.Mock).mockImplementation(async (id: number) => ({
    data: id === 7 ? [inboxTask] : [{ ...inboxTask, id: 12, title: "Later task", task_list_id: 8 }],
  }));
});

test("shows a loading state instead of an empty project board", async () => {
  let resolveProjects: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  (ProjectService.getProjects as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveProjects = resolve;
    })
  );

  renderWorkspace("/");

  expect(screen.getByLabelText("Loading project")).toBeInTheDocument();
  expect(screen.queryByText("Create your first project")).not.toBeInTheDocument();
  expect(screen.queryByText("Project not found")).not.toBeInTheDocument();

  resolveProjects({ data: [{ id: 1, name: "Project" }] });
  expect(await screen.findByRole("heading", { name: "Project" })).toBeInTheDocument();
});

test("shows a loading state instead of an empty task list", async () => {
  let resolveTasks: (value: { data: typeof inboxTask[] }) => void = () => {};
  (TaskService.getTasksByTasklistId as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveTasks = resolve;
    })
  );

  renderWorkspace("/project/1/list/7");

  expect(await screen.findByLabelText("Loading tasks")).toBeInTheDocument();
  expect(screen.queryByText("No tasks match this view")).not.toBeInTheDocument();

  resolveTasks({ data: [inboxTask] });
  expect(await screen.findByText("Existing task")).toBeInTheDocument();
});

test("shows project not found after a failed project load", async () => {
  (ProjectService.getProject as jest.Mock).mockRejectedValue({
    response: { data: { error: "Project not found" } },
  });
  renderWorkspace("/project/99");

  expect(await screen.findByRole("heading", { name: "Project not found" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Loading project")).not.toBeInTheDocument();
});

test("ignores a stale project list refresh", async () => {
  let resolveFirst: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  let resolveSecond: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  (ProjectService.getProjects as jest.Mock)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFirst = resolve;
      })
    )
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSecond = resolve;
      })
    );

  renderWorkspace("/");
  resolveFirst({ data: [{ id: 1, name: "Project" }] });
  expect(await screen.findByRole("heading", { name: "Project" })).toBeInTheDocument();

  const user = userEvent.setup();
  (ProjectService.createProject as jest.Mock).mockResolvedValue({ data: { id: 1, name: "Project" } });
  await user.type(screen.getByLabelText("New project"), "Another project");
  await user.click(screen.getByRole("button", { name: "Add" }));

  resolveSecond({ data: [{ id: 1, name: "Project" }, { id: 2, name: "Another project" }] });
  expect(await screen.findByRole("button", { name: "Another project" })).toBeInTheDocument();
});

test("keeps a successful project list after a newer refresh fails", async () => {
  let resolveInitial: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  (ProjectService.getProjects as jest.Mock)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveInitial = resolve;
      })
    )
    .mockRejectedValueOnce(new Error("refresh failed"));
  (ProjectService.createProject as jest.Mock).mockResolvedValue({ data: { id: 2, name: "Another project" } });

  const user = userEvent.setup();
  renderWorkspace("/");
  await user.type(screen.getByLabelText("New project"), "Another project");
  await user.click(screen.getByRole("button", { name: "Add" }));

  expect(screen.getByLabelText("Loading projects")).toBeInTheDocument();
  expect(screen.queryByText("No projects yet. Create one to start adding lists and tasks.")).not.toBeInTheDocument();
  expect(screen.queryByText("Create your first project")).not.toBeInTheDocument();

  resolveInitial({ data: [{ id: 1, name: "Project" }] });
  expect(await screen.findByRole("button", { name: "Project" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Loading projects")).not.toBeInTheDocument();
});

test("clears the project spinner when a refresh supersedes the first load", async () => {
  let resolveInitial: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  let resolveRefresh: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  (ProjectService.getProjects as jest.Mock)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveInitial = resolve;
      })
    )
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
  (ProjectService.createProject as jest.Mock).mockResolvedValue({ data: { id: 2, name: "Another project" } });

  const user = userEvent.setup();
  renderWorkspace("/");
  expect(screen.getByLabelText("Loading projects")).toBeInTheDocument();
  await user.type(screen.getByLabelText("New project"), "Another project");
  await user.click(screen.getByRole("button", { name: "Add" }));

  resolveRefresh({ data: [{ id: 1, name: "Project" }, { id: 2, name: "Another project" }] });
  expect(await screen.findByRole("button", { name: "Another project" })).toBeInTheDocument();
  resolveInitial({ data: [{ id: 1, name: "Project" }] });
  await waitFor(() => {
    expect(screen.queryByLabelText("Loading projects")).not.toBeInTheDocument();
  });
  expect(screen.getByRole("button", { name: "Another project" })).toBeInTheDocument();
});

test("ignores a list id that does not belong to the open project", async () => {
  renderWorkspace("/project/1/list/99");

  expect(await screen.findByText("Existing task")).toBeInTheDocument();
  expect(TaskService.getTasksByTasklistId).not.toHaveBeenCalledWith(99);
  expect(screen.getByRole("heading", { name: "Project" })).toBeInTheDocument();
});

test("shows validation when list or task names are blank", async () => {
  const user = userEvent.setup();
  renderWorkspace("/project/1/list/7");

  await screen.findByLabelText("New list");
  await user.click(screen.getByRole("button", { name: "Add list" }));
  expect(await screen.findByText("List name is required")).toBeInTheDocument();

  await user.type(screen.getByLabelText(/Task title/), "   ");
  await user.click(screen.getByRole("button", { name: "Add task" }));
  expect(await screen.findByText("Task title is required")).toBeInTheDocument();
});

test("keeps search text when opening another list", async () => {
  const user = userEvent.setup();
  render(
    <AppProvider>
      <MemoryRouter initialEntries={["/project/1"]}>
        <ProtectedRouter />
      </MemoryRouter>
    </AppProvider>
  );

  const searchFields = await screen.findAllByLabelText("Search tasks");
  await user.type(searchFields[0], "keep me");
  await user.click(await screen.findByText("Later"));

  await waitFor(() => {
    expect(screen.getAllByLabelText("Search tasks")[0]).toHaveValue("keep me");
  });
  expect(screen.getByText("Later")).toBeInTheDocument();
});

test("exposes a named delete control for each list", async () => {
  renderWorkspace("/project/1/list/7");
  expect(await screen.findByRole("button", { name: "Delete Inbox" })).toBeInTheDocument();
});

test("keeps the current board visible while projects refresh", async () => {
  const user = userEvent.setup();
  let resolveRefresh: (value: { data: Array<{ id: number; name: string }> }) => void = () => {};
  (ProjectService.createProject as jest.Mock).mockResolvedValue({ data: { id: 2, name: "Later project" } });
  renderWorkspace("/project/1/list/7");

  expect(await screen.findByRole("heading", { name: "Project" })).toBeInTheDocument();
  (ProjectService.getProjects as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveRefresh = resolve;
    })
  );

  await user.type(screen.getByLabelText("New project"), "Later project");
  await user.click(screen.getByRole("button", { name: "Add" }));

  expect(screen.getByRole("heading", { name: "Project" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Loading project")).not.toBeInTheDocument();
  resolveRefresh({ data: [{ id: 1, name: "Project" }] });
  await waitFor(() => {
    expect(ProjectService.getProjects).toHaveBeenCalled();
  });
});

test("keeps the current tasks visible while the list refreshes", async () => {
  const user = userEvent.setup();
  let resolveReload: (value: { data: typeof inboxTask[] }) => void = () => {};
  (TaskService.updateTaskById as jest.Mock).mockResolvedValue({ data: inboxTask });
  renderWorkspace("/project/1/list/7");

  expect(await screen.findByText("Existing task")).toBeInTheDocument();
  (TaskService.getTasksByTasklistId as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveReload = resolve;
    })
  );

  await user.click(screen.getByRole("checkbox", { name: /Mark Existing task complete/ }));
  expect(screen.getByText("Existing task")).toBeInTheDocument();
  expect(screen.queryByLabelText("Loading tasks")).not.toBeInTheDocument();
  resolveReload({ data: [inboxTask] });
  expect(await screen.findByText("Existing task")).toBeInTheDocument();
});

test("toggles completion without rewriting the other task fields", async () => {
  const user = userEvent.setup();
  (TaskService.updateTaskById as jest.Mock).mockResolvedValue({ data: inboxTask });
  renderWorkspace("/project/1/list/7");

  await user.click(await screen.findByRole("checkbox", { name: /Mark Existing task complete/ }));
  expect(TaskService.updateTaskById).toHaveBeenCalledWith(11, {
    task_status_id: 2,
  });
});
