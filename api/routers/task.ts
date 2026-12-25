import { getAllTasks, getTask, createTask, updateTask, deleteTask } from "../controllers/task";
import { Router } from "express";
import generalValidate from "./generalValidate";
import { check, param, query } from "express-validator";

const TaskRouter = Router();

TaskRouter.get(
  "/",
  query("tasklist").isInt().withMessage("tasklist must be an integer"),
  generalValidate,
  getAllTasks
);

TaskRouter.get(
  "/:task_id",
  param("task_id").isInt().withMessage("task_id must be an integer"),
  generalValidate,
  getTask
);

TaskRouter.post(
  "/",
  check("title").isString().trim().notEmpty().withMessage("title is required"),
  generalValidate,
  createTask
);

TaskRouter.put(
  "/:task_id",
  param("task_id").isInt().withMessage("task_id must be an integer"),
  generalValidate,
  updateTask
);

TaskRouter.delete(
  "/:task_id",
  param("task_id").isInt().withMessage("task_id must be an integer"),
  generalValidate,
  deleteTask
);

export default TaskRouter;
