import client from "../utils/api-client";
import { ITasklistDetails } from "../interfaces";

const getTasklistsByProjectId = async (
  projectId: number
): Promise<ITasklistDetails[]> => {
  const response = await client.get<ITasklistDetails[]>(
    `/project/${projectId}/tasklist`
  );
  return response.data;
};

const createTasklist = async (
  projectId: number,
  name: string
): Promise<ITasklistDetails> => {
  const response = await client.post<ITasklistDetails>(
    `/project/${projectId}/tasklist`,
    { name, project_id: projectId }
  );
  return response.data;
};

const deleteTasklist = async (
  projectId: number,
  tasklistId: number
): Promise<void> => {
  await client.delete(`/project/${projectId}/tasklist/${tasklistId}`);
};

const updateTasklist = async (
  projectId: number,
  tasklistId: number,
  name: string
): Promise<ITasklistDetails> => {
  const response = await client.put<ITasklistDetails>(
    `/project/${projectId}/tasklist/${tasklistId}`,
    { name }
  );
  return response.data;
};

const TasklistService = {
  getTasklistsByProjectId,
  createTasklist,
  deleteTasklist,
  updateTasklist,
};

export default TasklistService;
