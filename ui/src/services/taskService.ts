import { AxiosResponse } from "axios";
import client from "../utils/api-client";
import { ITaskDetails } from "../interfaces";

export type TaskWritePayload = {
  title: string;
  description?: string;
  due_date?: string | null;
  task_list_id: number;
  task_status_id?: number;
};

const getTasksByTasklistId = (
  tasklistId: number
): Promise<AxiosResponse<ITaskDetails[]>> => {
  return client.get<ITaskDetails[]>(`/task?tasklist=${tasklistId}`);
};

const createTask = (
  body: TaskWritePayload
): Promise<AxiosResponse<ITaskDetails>> => {
  return client.post<ITaskDetails>(`/task?tasklist=${body.task_list_id}`, body);
};

const deleteTaskById = (taskId: number): Promise<AxiosResponse<void>> => {
  return client.delete(`/task/${taskId}`);
};

const updateTaskById = (
  taskId: number,
  body: Partial<TaskWritePayload>
): Promise<AxiosResponse<ITaskDetails>> => {
  return client.put<ITaskDetails>(`/task/${taskId}`, body);
};

const TaskService = {
  getTasksByTasklistId,
  createTask,
  deleteTaskById,
  updateTaskById,
};

export default TaskService;
