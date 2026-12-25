import {
  getAllProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from "../../controllers/project";
import {
  getAllTasklists,
  getTasklist,
  createTasklist,
  updateTasklist,
  deleteTasklist,
} from "../../controllers/tasklist";
import { Router } from "express";
import { check, param } from "express-validator";
import generalValidate from "../generalValidate";

const ProjectRouter = Router();

ProjectRouter.get("/", generalValidate, getAllProjects);

ProjectRouter.get(
  "/:project_id",
  [param("project_id").isNumeric().withMessage("project_id must be numeric")],
  generalValidate,
  getProject
);

ProjectRouter.post(
  "/",
  check("name")
    .trim()
    .isLength({ min: 3 })
    .withMessage("Project name must be at least 3 characters"),
  generalValidate,
  createProject
);

ProjectRouter.put(
  "/:project_id",
  [
    param("project_id").isNumeric().withMessage("project_id must be numeric"),
    check("name")
      .trim()
      .isLength({ min: 3 })
      .withMessage("Project name must be at least 3 characters"),
  ],
  generalValidate,
  updateProject
);

ProjectRouter.delete(
  "/:project_id",
  param("project_id").isNumeric().withMessage("project_id must be numeric"),
  generalValidate,
  deleteProject
);

const TasklistRouter = Router({ mergeParams: true });

TasklistRouter.get(
  "/",
  param("project_id").isNumeric().withMessage("project_id must be numeric"),
  generalValidate,
  getAllTasklists
);

TasklistRouter.get(
  "/:tasklist_id",
  param("tasklist_id").isNumeric().withMessage("tasklist_id must be numeric"),
  generalValidate,
  getTasklist
);

TasklistRouter.post(
  "/",
  [
    param("project_id").isNumeric().withMessage("project_id must be numeric"),
    check("name").trim().notEmpty().withMessage("List name is required"),
  ],
  generalValidate,
  createTasklist
);

TasklistRouter.put(
  "/:tasklist_id",
  [
    param("project_id").isNumeric().withMessage("project_id must be numeric"),
    param("tasklist_id").isNumeric().withMessage("tasklist_id must be numeric"),
    check("name").trim().notEmpty().withMessage("List name is required"),
  ],
  generalValidate,
  updateTasklist
);

TasklistRouter.delete(
  "/:tasklist_id",
  [
    param("project_id").isNumeric().withMessage("project_id must be numeric"),
    param("tasklist_id").isNumeric().withMessage("tasklist_id must be numeric"),
  ],
  generalValidate,
  deleteTasklist
);

ProjectRouter.use("/:project_id/tasklist", TasklistRouter);

export default ProjectRouter;
