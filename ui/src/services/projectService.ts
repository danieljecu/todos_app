import { AxiosResponse } from "axios";
import client from "../utils/api-client";
import { IProjectDetails } from "../interfaces";

const getProjects = (): Promise<AxiosResponse<IProjectDetails[]>> => {
  return client.get<IProjectDetails[]>("/project");
};

const getProject = (
  projectId: number
): Promise<AxiosResponse<IProjectDetails>> => {
  return client.get<IProjectDetails>(`/project/${projectId}`);
};

const createProject = (name: string): Promise<AxiosResponse<IProjectDetails>> => {
  return client.post<IProjectDetails>("/project", { name });
};

const removeProjectById = (projectId: number): Promise<AxiosResponse<void>> => {
  return client.delete(`/project/${projectId}`);
};

const updateProjectById = (
  projectId: number,
  name: string
): Promise<AxiosResponse<IProjectDetails>> => {
  return client.put<IProjectDetails>(`/project/${projectId}`, { name });
};

const ProjectService = {
  getProjects,
  getProject,
  createProject,
  removeProjectById,
  updateProjectById,
};

export default ProjectService;
