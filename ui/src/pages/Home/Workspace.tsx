import React from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useCurrentUser } from "contexts/auth";
import { ProjectService, TasklistService, TaskService } from "services";
import { IProjectDetails, ITaskDetails, ITasklistDetails } from "interfaces";
import { STATUSES, TaskStatusEnum } from "constants/taskStatuses";
import { getApiErrorMessage } from "utils/api-client";
import { formatDueDate, toDateInput } from "utils/dates";
import { useColorMode } from "providers/app-provider";

type Filter = "all" | "active" | "completed";
type SortKey = "due" | "created" | "title";

type ConfirmState = {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
} | null;

export const Home = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavigate();
  const { projectId, listId } = useParams();
  const { user, logout } = useCurrentUser();
  const { mode, toggleColorMode } = useColorMode();

  const [projects, setProjects] = React.useState<IProjectDetails[]>([]);
  const [project, setProject] = React.useState<IProjectDetails | null>(null);
  const [tasks, setTasks] = React.useState<ITaskDetails[]>([]);
  const [loadingProjects, setLoadingProjects] = React.useState(true);
  const [loadingBoard, setLoadingBoard] = React.useState(false);
  const [loadingTasks, setLoadingTasks] = React.useState(false);
  const [projectLoadFailed, setProjectLoadFailed] = React.useState(false);
  const [error, setError] = React.useState("");
  const [projectName, setProjectName] = React.useState("");
  const [listName, setListName] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDescription, setTaskDescription] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [sortKey, setSortKey] = React.useState<SortKey>("due");
  const [search, setSearch] = React.useState("");
  const [editingProjectId, setEditingProjectId] = React.useState<number | null>(null);
  const [editingProjectName, setEditingProjectName] = React.useState("");
  const [editingListId, setEditingListId] = React.useState<number | null>(null);
  const [editingListName, setEditingListName] = React.useState("");
  const [editingTask, setEditingTask] = React.useState<ITaskDetails | null>(null);
  const [editingTaskOriginal, setEditingTaskOriginal] = React.useState<ITaskDetails | null>(null);
  const [editTaskError, setEditTaskError] = React.useState("");
  const [confirm, setConfirm] = React.useState<ConfirmState>(null);
  const [confirmError, setConfirmError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const projectRequestId = React.useRef(0);
  const taskRequestId = React.useRef(0);

  const selectedProjectId = projectId ? Number(projectId) : projects[0]?.id;
  const parsedListId = listId ? Number(listId) : NaN;
  const routeListId = Number.isInteger(parsedListId) ? parsedListId : undefined;
  const listsForProject =
    project && project.id === selectedProjectId ? project.task_lists : [];
  const selectedListId =
    routeListId && listsForProject.some((list) => list.id === routeListId)
      ? routeListId
      : listsForProject[0]?.id;
  const selectedProjectIdRef = React.useRef(selectedProjectId);
  const selectedListIdRef = React.useRef(selectedListId);
  const loadedProjectIdRef = React.useRef<number | null>(null);
  const projectsRequestId = React.useRef(0);
  const appliedProjectsRequestId = React.useRef(0);
  const projectsInFlight = React.useRef(0);
  const projectsRef = React.useRef<IProjectDetails[]>([]);

  const loadProjects = React.useCallback(async (background = false) => {
    const requestId = ++projectsRequestId.current;
    projectsInFlight.current += 1;
    if (!background) {
      setLoadingProjects(true);
      setError("");
    }
    try {
      const response = await ProjectService.getProjects();
      if (requestId < appliedProjectsRequestId.current) {
        return projectsRef.current;
      }
      appliedProjectsRequestId.current = requestId;
      projectsRef.current = response.data;
      setProjects(response.data);
      setLoadingProjects(false);
      return response.data;
    } catch (err) {
      if (requestId !== projectsRequestId.current) {
        return projectsRef.current;
      }
      setError(getApiErrorMessage(err, "Unable to load projects"));
      return projectsRef.current;
    } finally {
      projectsInFlight.current -= 1;
      if (appliedProjectsRequestId.current > 0 || projectsInFlight.current === 0) {
        setLoadingProjects(false);
      }
    }
  }, []);

  const loadProject = React.useCallback(async (id: number) => {
    if (id !== selectedProjectIdRef.current) return null;
    const requestId = ++projectRequestId.current;
    if (loadedProjectIdRef.current !== id) {
      setLoadingBoard(true);
    }
    setProjectLoadFailed(false);
    setError("");
    try {
      const response = await ProjectService.getProject(id);
      if (requestId !== projectRequestId.current) return null;
      if (id !== selectedProjectIdRef.current) return null;
      loadedProjectIdRef.current = response.data.id;
      setProject(response.data);
      return response.data;
    } catch (err) {
      if (requestId !== projectRequestId.current) return null;
      if (id !== selectedProjectIdRef.current) return null;
      loadedProjectIdRef.current = null;
      setProject(null);
      setProjectLoadFailed(true);
      setError(getApiErrorMessage(err, "Unable to load this project"));
      return null;
    } finally {
      if (requestId === projectRequestId.current) {
        setLoadingBoard(false);
      }
    }
  }, []);

  const loadTasks = React.useCallback(async (id: number, showLoading = false) => {
    if (id !== selectedListIdRef.current) return;
    const requestId = ++taskRequestId.current;
    if (showLoading) {
      setLoadingTasks(true);
    }
    try {
      const response = await TaskService.getTasksByTasklistId(id);
      if (requestId !== taskRequestId.current) return;
      if (id !== selectedListIdRef.current) return;
      setTasks(response.data);
    } catch (err) {
      if (requestId !== taskRequestId.current) return;
      if (id !== selectedListIdRef.current) return;
      setTasks([]);
      setError(getApiErrorMessage(err, "Unable to load tasks"));
    } finally {
      if (requestId === taskRequestId.current) {
        setLoadingTasks(false);
      }
    }
  }, []);

  React.useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  React.useEffect(() => {
    selectedProjectIdRef.current = selectedProjectId;
    if (!selectedProjectId) {
      loadedProjectIdRef.current = null;
      setProject(null);
      setTasks([]);
      setProjectLoadFailed(false);
      return;
    }
    loadProject(selectedProjectId);
  }, [selectedProjectId, loadProject]);

  React.useEffect(() => {
    if (!project || project.id !== selectedProjectId || !routeListId) return;
    if (project.task_lists.some((list) => list.id === routeListId)) return;
    const fallback = project.task_lists[0];
    navigate(
      fallback ? `/project/${project.id}/list/${fallback.id}` : `/project/${project.id}`,
      { replace: true }
    );
  }, [navigate, project, routeListId, selectedProjectId]);

  React.useEffect(() => {
    selectedListIdRef.current = selectedListId;
    if (!selectedListId) {
      setTasks([]);
      setLoadingTasks(false);
      return;
    }
    setTasks([]);
    setLoadingTasks(true);
    loadTasks(selectedListId, true);
  }, [selectedListId, loadTasks]);

  const visibleTasks = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (filter === "active") return task.task_status_id !== TaskStatusEnum.Completed;
        if (filter === "completed") return task.task_status_id === TaskStatusEnum.Completed;
        return true;
      })
      .filter((task) => {
        if (!query) return true;
        return (
          task.title.toLowerCase().includes(query) ||
          (task.description || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        switch (sortKey) {
          case "title":
            return a.title.localeCompare(b.title);
          case "created":
            return String(b.created_at || "").localeCompare(String(a.created_at || ""));
          case "due":
            return String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"));
          default: {
            const exhaustive: never = sortKey;
            return exhaustive;
          }
        }
      });
  }, [tasks, filter, search, sortKey]);

  const refreshBoard = async () => {
    const nextProjects = await loadProjects(true);
    if (selectedProjectId) {
      await loadProject(selectedProjectId);
    } else if (nextProjects[0]) {
      navigate(`/project/${nextProjects[0].id}`);
    }
    if (selectedListId) await loadTasks(selectedListId);
  };

  const reloadProjectIfCurrent = async (id: number) => {
    if (selectedProjectIdRef.current === id) {
      await loadProject(id);
    }
  };

  const reloadTasksIfCurrent = async (id: number) => {
    if (selectedListIdRef.current === id) {
      await loadTasks(id);
    }
  };

  const handleCreateProject = async (event: React.FormEvent) => {
    event.preventDefault();
    if (projectName.trim().length < 3) {
      setError("Project name must be at least 3 characters");
      return;
    }
    setBusy(true);
    try {
      const response = await ProjectService.createProject(projectName.trim());
      setProjectName("");
      await loadProjects(true);
      navigate(`/project/${response.data.id}`);
      toast.success("Project created");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create project"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateList = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedProjectId) return;
    if (!listName.trim()) {
      setError("List name is required");
      return;
    }
    setBusy(true);
    try {
      const created = await TasklistService.createTasklist(selectedProjectId, listName.trim());
      setListName("");
      await loadProject(selectedProjectId);
      await loadProjects(true);
      navigate(`/project/${selectedProjectId}/list/${created.id}`);
      toast.success("List created");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create list"));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedListId) return;
    if (!taskTitle.trim()) {
      setError("Task title is required");
      return;
    }
    setBusy(true);
    try {
      await TaskService.createTask({
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        due_date: taskDueDate || null,
        task_list_id: selectedListId,
        task_status_id: TaskStatusEnum.NotStarted,
      });
      setTaskTitle("");
      setTaskDescription("");
      setTaskDueDate("");
      await loadTasks(selectedListId);
      toast.success("Task added");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to add task"));
    } finally {
      setBusy(false);
    }
  };

  const openConfirm = (nextConfirm: NonNullable<ConfirmState>) => {
    setConfirmError("");
    setConfirm(nextConfirm);
  };

  const runConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    setConfirmError("");
    try {
      await confirm.onConfirm();
      setConfirm(null);
    } catch (err) {
      setConfirmError(getApiErrorMessage(err, "Unable to complete that action"));
    } finally {
      setBusy(false);
    }
  };

  const saveProjectName = async (id: number) => {
    const name = editingProjectName.trim();
    if (name.length < 3) {
      setError("Project name must be at least 3 characters");
      return;
    }
    try {
      await ProjectService.updateProjectById(id, name);
      setEditingProjectId(null);
      await refreshBoard();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to rename project"));
    }
  };

  const saveListName = async () => {
    if (!project || !selectedListId) return;
    const name = editingListName.trim();
    if (!name) {
      setError("List name is required");
      return;
    }
    try {
      await TasklistService.updateTasklist(project.id, selectedListId, name);
      setEditingListId(null);
      await reloadProjectIfCurrent(project.id);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to rename list"));
    }
  };

  return (
    <Box sx={{ minHeight: "100vh" }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid", borderColor: "divider" }}>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 64 }, px: { xs: 1.5, sm: 2 } }}>
          <Typography variant="h5" component="p" sx={{ flexGrow: 1 }}>
            Todos
          </Typography>
          <TextField
            size="small"
            label="Search tasks"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ display: { xs: "none", sm: "block" }, minWidth: 220 }}
          />
          <Typography color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
            {user?.email}
          </Typography>
          <IconButton aria-label="toggle dark mode" color="inherit" onClick={toggleColorMode}>
            {mode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
          </IconButton>
          <Button
            color="inherit"
            startIcon={<LogoutIcon />}
            onClick={async () => {
              await logout();
            }}
          >
            Log out
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "280px minmax(0, 1fr)" },
          minHeight: "calc(100vh - 72px)",
        }}
      >
        <Box
          component="nav"
          aria-label="Projects"
          sx={{
            borderRight: { md: "1px solid" },
            borderColor: "divider",
            p: 2,
            bgcolor: "background.paper",
            minWidth: 0,
          }}
        >
          <Typography variant="h6" sx={{ mb: 1 }}>
            Projects
          </Typography>
          <Box component="form" onSubmit={handleCreateProject} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                label="New project"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                fullWidth
              />
              <Button type="submit" variant="contained" disabled={busy}>
                Add
              </Button>
            </Stack>
          </Box>

          {loadingProjects ? (
            <CircularProgress size={24} aria-label="Loading projects" />
          ) : projects.length === 0 ? (
            <Typography color="text.secondary">
              No projects yet. Create one to start adding lists and tasks.
            </Typography>
          ) : isMobile ? (
            <Stack spacing={1}>
              <FormControl fullWidth>
                <InputLabel id="project-select-label">Current project</InputLabel>
                <Select
                  labelId="project-select-label"
                  label="Current project"
                  value={selectedProjectId || ""}
                  onChange={(event) => navigate(`/project/${event.target.value}`)}
                >
                  {projects.map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      {item.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {selectedProjectId ? (
                <Stack direction="row" spacing={1}>
                  <Button
                    startIcon={<EditOutlinedIcon />}
                    onClick={() => {
                      const current = projects.find((item) => item.id === selectedProjectId);
                      setEditingProjectId(selectedProjectId);
                      setEditingProjectName(current?.name || "");
                    }}
                  >
                    Rename
                  </Button>
                  <Button
                    color="error"
                    startIcon={<DeleteOutlineIcon />}
                    onClick={() => {
                      const current = projects.find((item) => item.id === selectedProjectId);
                      if (!current) return;
                      openConfirm({
                        title: "Delete project?",
                        body: `“${current.name}” and all of its lists and tasks will be removed.`,
                        confirmLabel: "Delete project",
                        onConfirm: async () => {
                          await ProjectService.removeProjectById(current.id);
                          toast.success("Project deleted");
                          const remaining = await loadProjects(true);
                          if (current.id === selectedProjectId) {
                            navigate(remaining[0] ? `/project/${remaining[0].id}` : "/");
                          }
                        },
                      });
                    }}
                  >
                    Delete
                  </Button>
                </Stack>
              ) : null}
              {editingProjectId === selectedProjectId ? (
                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    label="Project name"
                    value={editingProjectName}
                    onChange={(event) => setEditingProjectName(event.target.value)}
                    fullWidth
                    autoFocus
                  />
                  <Button
                    onClick={async () => {
                      if (!selectedProjectId) return;
                      await saveProjectName(selectedProjectId);
                    }}
                  >
                    Save
                  </Button>
                </Stack>
              ) : null}
            </Stack>
          ) : (
            <Stack spacing={1}>
              {projects.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    border: "1px solid",
                    borderColor: item.id === selectedProjectId ? "primary.main" : "divider",
                    borderRadius: 2,
                    p: 1,
                  }}
                >
                  {editingProjectId === item.id ? (
                    <Stack direction="row" spacing={1}>
                      <TextField
                        size="small"
                        label="Project name"
                        value={editingProjectName}
                        onChange={(event) => setEditingProjectName(event.target.value)}
                        fullWidth
                        autoFocus
                      />
                      <Button onClick={() => saveProjectName(item.id)}>
                        Save
                      </Button>
                    </Stack>
                  ) : (
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Button
                        onClick={() => navigate(`/project/${item.id}`)}
                        sx={{ justifyContent: "flex-start", flexGrow: 1 }}
                      >
                        {item.name}
                      </Button>
                      <IconButton
                        aria-label={`Rename ${item.name}`}
                        onClick={() => {
                          setEditingProjectId(item.id);
                          setEditingProjectName(item.name);
                        }}
                      >
                        <EditOutlinedIcon />
                      </IconButton>
                      <IconButton
                        aria-label={`Delete ${item.name}`}
                        onClick={() =>
                          openConfirm({
                            title: "Delete project?",
                            body: `“${item.name}” and all of its lists and tasks will be removed.`,
                            confirmLabel: "Delete project",
                            onConfirm: async () => {
                              await ProjectService.removeProjectById(item.id);
                              toast.success("Project deleted");
                              const remaining = await loadProjects(true);
                              if (item.id === selectedProjectId) {
                                navigate(remaining[0] ? `/project/${remaining[0].id}` : "/");
                              }
                            },
                          })
                        }
                      >
                        <DeleteOutlineIcon />
                      </IconButton>
                    </Stack>
                  )}
                </Box>
              ))}
            </Stack>
          )}
        </Box>

        <Box sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          ) : null}

          <TextField
            size="small"
            label="Search tasks"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            fullWidth
            sx={{ display: { xs: "block", sm: "none" }, mb: 2 }}
          />

          {(loadingProjects && projects.length === 0) ||
          (Boolean(selectedProjectId) &&
            (loadingBoard ||
              (project?.id !== selectedProjectId && !projectLoadFailed))) ? (
            <CircularProgress aria-label="Loading project" />
          ) : !selectedProjectId ? (
            <PaperEmpty
              title="Create your first project"
              body="Projects group related lists, like Personal or Work."
            />
          ) : !project || project.id !== selectedProjectId ? (
            <PaperEmpty title="Project not found" body="Choose another project from the list." />
          ) : (
            <Stack spacing={3}>
              <Box>
                <Typography variant="h4" component="h1">
                  {project.name}
                </Typography>
                <Typography color="text.secondary">
                  {project.task_lists.length} list{project.task_lists.length === 1 ? "" : "s"}
                </Typography>
              </Box>

              <Box component="form" onSubmit={handleCreateList}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <TextField
                    label="New list"
                    value={listName}
                    onChange={(event) => setListName(event.target.value)}
                    fullWidth
                  />
                  <Button type="submit" variant="outlined" disabled={busy}>
                    Add list
                  </Button>
                </Stack>
              </Box>

              {project.task_lists.length === 0 ? (
                <PaperEmpty
                  title="No lists yet"
                  body="Add a list such as Today or Errands, then start capturing tasks."
                />
              ) : (
                <>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ width: "100%", minWidth: 0 }}>
                    {project.task_lists.map((list: ITasklistDetails) => (
                      <Stack
                        key={list.id}
                        direction="row"
                        spacing={0.5}
                        alignItems="center"
                        sx={{
                          maxWidth: "100%",
                          minWidth: 0,
                          width: { xs: "100%", sm: "auto" },
                        }}
                      >
                        <Chip
                          label={list.name}
                          color={list.id === selectedListId ? "primary" : "default"}
                          onClick={() => navigate(`/project/${project.id}/list/${list.id}`)}
                          sx={{
                            maxWidth: { xs: "calc(100% - 52px)", sm: "none" },
                            minWidth: 0,
                            "& .MuiChip-label": {
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            },
                          }}
                        />
                        <IconButton
                          aria-label={`Delete ${list.name}`}
                          sx={{ flexShrink: 0 }}
                          onClick={() =>
                            openConfirm({
                              title: "Delete list?",
                              body: `“${list.name}” and its tasks will be removed.`,
                              confirmLabel: "Delete list",
                              onConfirm: async () => {
                                await TasklistService.deleteTasklist(project.id, list.id);
                                toast.success("List deleted");
                                await reloadProjectIfCurrent(project.id);
                                if (list.id === selectedListIdRef.current) {
                                  navigate(`/project/${project.id}`);
                                }
                              },
                            })
                          }
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Stack>
                    ))}
                  </Stack>

                  {selectedListId ? (
                    <Stack spacing={2}>
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                        {editingListId === selectedListId ? (
                          <>
                            <TextField
                              size="small"
                              label="List name"
                              value={editingListName}
                              onChange={(event) => setEditingListName(event.target.value)}
                            />
                            <Button onClick={saveListName}>
                              Save list
                            </Button>
                          </>
                        ) : (
                          <Button
                            startIcon={<EditOutlinedIcon />}
                            onClick={() => {
                              const current = project.task_lists.find((list) => list.id === selectedListId);
                              setEditingListId(selectedListId);
                              setEditingListName(current?.name || "");
                            }}
                          >
                            Rename list
                          </Button>
                        )}
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                          <InputLabel id="filter-label">Show</InputLabel>
                          <Select
                            labelId="filter-label"
                            label="Show"
                            value={filter}
                            onChange={(event) => setFilter(event.target.value as Filter)}
                          >
                            <MenuItem value="all">All tasks</MenuItem>
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="completed">Completed</MenuItem>
                          </Select>
                        </FormControl>
                        <FormControl size="small" sx={{ minWidth: 150 }}>
                          <InputLabel id="sort-label">Sort</InputLabel>
                          <Select
                            labelId="sort-label"
                            label="Sort"
                            value={sortKey}
                            onChange={(event) => setSortKey(event.target.value as SortKey)}
                          >
                            <MenuItem value="due">Due date</MenuItem>
                            <MenuItem value="created">Newest</MenuItem>
                            <MenuItem value="title">Title</MenuItem>
                          </Select>
                        </FormControl>
                      </Stack>

                      <Box
                        component="form"
                        onSubmit={handleCreateTask}
                        sx={{
                          p: 2,
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                          bgcolor: "background.paper",
                        }}
                      >
                        <Stack spacing={1.5}>
                          <TextField
                            label="Task title"
                            value={taskTitle}
                            onChange={(event) => setTaskTitle(event.target.value)}
                            required
                            fullWidth
                          />
                          <TextField
                            label="Description"
                            value={taskDescription}
                            onChange={(event) => setTaskDescription(event.target.value)}
                            fullWidth
                            multiline
                            minRows={2}
                          />
                          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <TextField
                              label="Due date"
                              type="date"
                              value={taskDueDate}
                              onChange={(event) => setTaskDueDate(event.target.value)}
                              InputLabelProps={{ shrink: true }}
                              fullWidth
                            />
                            <Button type="submit" variant="contained" disabled={busy}>
                              Add task
                            </Button>
                          </Stack>
                        </Stack>
                      </Box>

                      {loadingTasks ? (
                        <CircularProgress aria-label="Loading tasks" />
                      ) : visibleTasks.length === 0 ? (
                        <PaperEmpty
                          title="No tasks match this view"
                          body="Add a task, or change the filter and search to see more."
                        />
                      ) : (
                        <Stack spacing={1.5} divider={<Divider flexItem />}>
                          {visibleTasks.map((task) => {
                            const completed = task.task_status_id === TaskStatusEnum.Completed;
                            return (
                              <Box
                                key={task.id}
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns: "auto 1fr auto",
                                  gap: 1,
                                  alignItems: "start",
                                  opacity: completed ? 0.72 : 1,
                                }}
                              >
                                <Checkbox
                                  checked={completed}
                                  inputProps={{ "aria-label": `Mark ${task.title} ${completed ? "incomplete" : "complete"}` }}
                                  onChange={async () => {
                                    try {
                                      await TaskService.updateTaskById(task.id, {
                                        task_status_id: completed
                                          ? TaskStatusEnum.NotStarted
                                          : TaskStatusEnum.Completed,
                                      });
                                      await reloadTasksIfCurrent(task.task_list_id);
                                    } catch (err) {
                                      setError(getApiErrorMessage(err, "Unable to update task"));
                                    }
                                  }}
                                />
                                <Box>
                                  <Typography sx={{ textDecoration: completed ? "line-through" : "none", fontWeight: 700 }}>
                                    {task.title}
                                  </Typography>
                                  <Typography color="text.secondary" variant="body2">
                                    {task.description || "No description"}
                                  </Typography>
                                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                                    <Chip size="small" label={STATUSES[task.task_status_id]?.name || "Unknown"} />
                                    <Chip size="small" variant="outlined" label={formatDueDate(task.due_date)} />
                                  </Stack>
                                </Box>
                                <Stack direction="row">
                                  <IconButton
                                    aria-label={`Edit ${task.title}`}
                                    onClick={() => {
                                      setEditTaskError("");
                                      setEditingTask(task);
                                      setEditingTaskOriginal(task);
                                    }}
                                  >
                                    <EditOutlinedIcon />
                                  </IconButton>
                                  <IconButton
                                    aria-label={`Delete ${task.title}`}
                                    onClick={() =>
                                      openConfirm({
                                        title: "Delete task?",
                                        body: `“${task.title}” will be removed.`,
                                        confirmLabel: "Delete task",
                                        onConfirm: async () => {
                                          await TaskService.deleteTaskById(task.id);
                                          await reloadTasksIfCurrent(task.task_list_id);
                                          toast.success("Task deleted");
                                        },
                                      })
                                    }
                                  >
                                    <DeleteOutlineIcon />
                                  </IconButton>
                                </Stack>
                              </Box>
                            );
                          })}
                        </Stack>
                      )}
                    </Stack>
                  ) : null}
                </>
              )}
            </Stack>
          )}
        </Box>
      </Box>

      <Dialog
        open={Boolean(editingTask)}
        onClose={() => {
          setEditingTask(null);
          setEditingTaskOriginal(null);
          setEditTaskError("");
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Edit task</DialogTitle>
        <DialogContent>
          {editingTask ? (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {editTaskError ? (
                <Alert severity="error" role="alert">
                  {editTaskError}
                </Alert>
              ) : null}
              <TextField
                label="Title"
                value={editingTask.title}
                onChange={(event) => setEditingTask({ ...editingTask, title: event.target.value })}
                fullWidth
              />
              <TextField
                label="Description"
                value={editingTask.description || ""}
                onChange={(event) => setEditingTask({ ...editingTask, description: event.target.value })}
                fullWidth
                multiline
                minRows={3}
              />
              <TextField
                label="Due date"
                type="date"
                value={toDateInput(editingTask.due_date)}
                onChange={(event) => setEditingTask({ ...editingTask, due_date: event.target.value })}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
              <FormControl fullWidth>
                <InputLabel id="status-label">Status</InputLabel>
                <Select
                  labelId="status-label"
                  label="Status"
                  value={editingTask.task_status_id}
                  onChange={(event) =>
                    setEditingTask({ ...editingTask, task_status_id: Number(event.target.value) })
                  }
                >
                  {STATUSES.map((status) => (
                    <MenuItem key={status.id} value={status.id}>
                      {status.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setEditingTask(null);
              setEditingTaskOriginal(null);
              setEditTaskError("");
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={async () => {
              if (!editingTask) return;
              if (!editingTask.title.trim()) {
                setEditTaskError("Task title is required");
                return;
              }
              try {
                const nextTitle = editingTask.title.trim();
                const payload: {
                  title?: string;
                  description?: string;
                  due_date?: string | null;
                  task_status_id?: number;
                } = {};
                if (!editingTaskOriginal || nextTitle !== editingTaskOriginal.title) {
                  payload.title = nextTitle;
                }
                if (!editingTaskOriginal || (editingTask.description || "") !== (editingTaskOriginal.description || "")) {
                  payload.description = editingTask.description;
                }
                if (
                  !editingTaskOriginal ||
                  toDateInput(editingTask.due_date) !== toDateInput(editingTaskOriginal.due_date)
                ) {
                  payload.due_date = editingTask.due_date || null;
                }
                if (!editingTaskOriginal || editingTask.task_status_id !== editingTaskOriginal.task_status_id) {
                  payload.task_status_id = editingTask.task_status_id;
                }
                if (Object.keys(payload).length > 0) {
                  await TaskService.updateTaskById(editingTask.id, payload);
                  await reloadTasksIfCurrent(editingTask.task_list_id);
                }
                setEditingTask(null);
                setEditingTaskOriginal(null);
                setEditTaskError("");
                toast.success("Task updated");
              } catch (err) {
                setEditTaskError(getApiErrorMessage(err, "Unable to update task"));
              }
            }}
          >
            Save task
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(confirm)}
        onClose={() => {
          setConfirm(null);
          setConfirmError("");
        }}
      >
        <DialogTitle>{confirm?.title}</DialogTitle>
        <DialogContent>
          <Typography>{confirm?.body}</Typography>
          {confirmError ? (
            <Alert severity="error" sx={{ mt: 2 }} role="alert">
              {confirmError}
            </Alert>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setConfirm(null);
              setConfirmError("");
            }}
          >
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={runConfirm} disabled={busy}>
            {confirm?.confirmLabel}
          </Button>
        </DialogActions>
      </Dialog>
      <Outlet />
    </Box>
  );
};

function PaperEmpty({ title, body }: { title: string; body: string }) {
  return (
    <Box
      sx={{
        p: 3,
        border: "1px dashed",
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Typography variant="h6">{title}</Typography>
      <Typography color="text.secondary">{body}</Typography>
    </Box>
  );
}
