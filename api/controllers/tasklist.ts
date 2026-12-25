import { Request, Response } from "express";
import { ProjectService, TasklistService } from "./../services";

function requireUserId(req: Request, res: Response): number | null {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return userId;
}

async function assertProjectAccess(req: Request, res: Response, projectId: number) {
  const userId = requireUserId(req, res);
  if (!userId) return false;
  const allowed = await ProjectService.userCanAccessProject(userId, projectId);
  if (!allowed) {
    res.status(404).json({ error: "Project not found" });
    return false;
  }
  return true;
}

async function getAllTasklists(req: Request, res: Response) {
  const projectId = Number(req.params.project_id);
  if (!(await assertProjectAccess(req, res, projectId))) return;

  try {
    const tasklists = await TasklistService.getTasklistsByProjectId(projectId);
    res.status(200).json(tasklists);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to load lists" });
  }
}

async function getTasklist(req: Request, res: Response) {
  const projectId = Number(req.params.project_id);
  if (!(await assertProjectAccess(req, res, projectId))) return;

  try {
    const tasklist = await TasklistService.getTasklistById(Number(req.params.tasklist_id));
    if (!tasklist || tasklist.project_id !== projectId) {
      res.status(404).json({ error: "List not found" });
      return;
    }
    res.status(200).json(tasklist);
  } catch (db_error) {
    res.status(404).json({ error: "List not found" });
  }
}

async function createTasklist(req: Request, res: Response) {
  const projectId = Number(req.params.project_id ?? req.body.project_id);
  if (!(await assertProjectAccess(req, res, projectId))) return;

  const name = String(req.body.name ?? "").trim();
  if (!name) {
    res.status(400).json({ error: "List name is required" });
    return;
  }

  try {
    const tasklist = await TasklistService.createTasklist(projectId, name);
    res.status(201).json(tasklist);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to create list" });
  }
}

async function updateTasklist(req: Request, res: Response) {
  const projectId = Number(req.params.project_id);
  if (!(await assertProjectAccess(req, res, projectId))) return;

  const name = String(req.body.name ?? "").trim();
  if (!name) {
    res.status(400).json({ error: "List name is required" });
    return;
  }

  try {
    const existing = await TasklistService.getTasklistById(Number(req.params.tasklist_id));
    if (!existing || existing.project_id !== projectId) {
      res.status(404).json({ error: "List not found" });
      return;
    }
    const tasklist = await TasklistService.updateTasklist(
      Number(req.params.tasklist_id),
      name,
      projectId
    );
    res.status(200).json(tasklist);
  } catch (db_error) {
    res.status(404).json({ error: "List not found" });
  }
}

async function deleteTasklist(req: Request, res: Response) {
  const projectId = Number(req.params.project_id);
  if (!(await assertProjectAccess(req, res, projectId))) return;

  try {
    const existing = await TasklistService.getTasklistById(Number(req.params.tasklist_id));
    if (!existing || existing.project_id !== projectId) {
      res.status(404).json({ error: "List not found" });
      return;
    }
    await TasklistService.deleteTasklist(Number(req.params.tasklist_id));
    res.sendStatus(204);
  } catch (db_error) {
    res.status(404).json({ error: "List not found" });
  }
}

export {
  getAllTasklists,
  getTasklist,
  createTasklist,
  updateTasklist,
  deleteTasklist,
};
