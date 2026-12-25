import { Request, Response } from "express";
import { ProjectService, TaskService, TasklistService } from "./../services/";

function requireUserId(req: Request, res: Response): number | null {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return userId;
}

async function assertTasklistAccess(req: Request, res: Response, tasklistId: number) {
  const userId = requireUserId(req, res);
  if (!userId) return false;

  const projectId = await TasklistService.getProjectIdForTasklist(tasklistId);
  if (!projectId) {
    res.status(404).json({ error: "List not found" });
    return false;
  }

  const allowed = await ProjectService.userCanAccessProject(userId, projectId);
  if (!allowed) {
    res.status(404).json({ error: "List not found" });
    return false;
  }
  return true;
}

async function getAllTasks(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const tasklistId = req.query.tasklist ? Number(req.query.tasklist) : undefined;
  if (!tasklistId) {
    res.status(400).json({ error: "tasklist query parameter is required" });
    return;
  }
  if (!(await assertTasklistAccess(req, res, tasklistId))) return;

  try {
    const tasks = await TaskService.getTasksByTasklistId(String(tasklistId));
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ error: "Unable to load tasks" });
  }
}

async function getTask(req: Request, res: Response) {
  try {
    const task = await TaskService.getTask(String(req.params.task_id));
    if (!task?.task_list_id) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    if (!(await assertTasklistAccess(req, res, task.task_list_id))) return;
    res.status(200).json(task);
  } catch (db_error) {
    res.status(404).json({ error: "Task not found" });
  }
}

async function createTask(req: Request, res: Response) {
  const taskListId = Number(req.body.task_list_id ?? req.query.tasklist);
  if (!taskListId) {
    res.status(400).json({ error: "task_list_id is required" });
    return;
  }
  if (!(await assertTasklistAccess(req, res, taskListId))) return;

  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  if (!title) {
    res.status(400).json({ error: "Task title is required" });
    return;
  }

  try {
    const task = await TaskService.createTask(
      title,
      req.body.description,
      req.body.due_date,
      taskListId,
      req.body.task_status_id
    );
    res.status(201).json(task);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to create task" });
  }
}

async function updateTask(req: Request, res: Response) {
  try {
    const existing = await TaskService.getTask(String(req.params.task_id));
    if (!existing?.task_list_id) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    if (!(await assertTasklistAccess(req, res, existing.task_list_id))) return;

    if (req.body.task_list_id && Number(req.body.task_list_id) !== existing.task_list_id) {
      if (!(await assertTasklistAccess(req, res, Number(req.body.task_list_id)))) return;
    }

    if (req.body.title !== undefined && (typeof req.body.title !== "string" || !req.body.title.trim())) {
      res.status(400).json({ error: "Task title is required" });
      return;
    }

    const task = await TaskService.updateTaskById(
      String(req.params.task_id),
      req.body.title !== undefined ? req.body.title.trim() : undefined,
      req.body.description,
      req.body.due_date,
      req.body.task_list_id,
      req.body.task_status_id
    );
    res.status(200).json(task);
  } catch (db_error) {
    res.status(404).json({ error: "Task not found" });
  }
}

async function deleteTask(req: Request, res: Response) {
  try {
    const existing = await TaskService.getTask(String(req.params.task_id));
    if (!existing?.task_list_id) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    if (!(await assertTasklistAccess(req, res, existing.task_list_id))) return;

    await TaskService.deleteTaskById(String(req.params.task_id));
    res.sendStatus(204);
  } catch (db_error) {
    res.status(404).json({ error: "Task not found" });
  }
}

export { getAllTasks, getTask, createTask, updateTask, deleteTask };
