import { Request, Response } from "express";
import { ProjectService } from "./../services/";

function requireUserId(req: Request, res: Response): number | null {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return userId;
}

async function getAllProjects(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const projects = await ProjectService.getProjectsWithTasklistIds(userId);
    res.status(200).json(projects);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to load projects" });
  }
}

async function getProject(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const project = await ProjectService.getProjectById(String(req.params.project_id), userId);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.status(200).json(project);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to load project" });
  }
}

async function createProject(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const name = String(req.body.name ?? "").trim();
  if (name.length < 3) {
    res.status(400).json({ error: "Project name must be at least 3 characters" });
    return;
  }

  try {
    const project = await ProjectService.createProject(name, userId);
    res.status(201).json(project);
  } catch (db_error) {
    res.status(500).json({ error: "Unable to create project" });
  }
}

async function updateProject(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const name = String(req.body.name ?? "").trim();
  if (name.length < 3) {
    res.status(400).json({ error: "Project name must be at least 3 characters" });
    return;
  }

  try {
    const project = await ProjectService.updateProject(
      String(req.params.project_id),
      name,
      userId
    );
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.status(200).json(project);
  } catch (db_error) {
    res.status(404).json({ error: "Project not found" });
  }
}

async function deleteProject(req: Request, res: Response) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const deleted = await ProjectService.deleteProject(String(req.params.project_id), userId);
    if (!deleted) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.sendStatus(204);
  } catch (db_error) {
    res.status(404).json({ error: "Project not found" });
  }
}

export {
  getAllProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
};
