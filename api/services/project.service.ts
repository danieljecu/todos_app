import { prisma } from "../utils/db_client";

const projectListSelect = {
  id: true,
  name: true,
  task_lists: {
    select: {
      id: true,
      name: true,
      project_id: true,
    },
  },
} as const;

const projectDetailSelect = {
  id: true,
  name: true,
  task_lists: {
    select: {
      id: true,
      name: true,
      project_id: true,
      tasks: {
        select: {
          id: true,
          title: true,
          description: true,
          due_date: true,
          created_at: true,
          comments: true,
          task_list_id: true,
          task_status_id: true,
        },
      },
    },
  },
} as const;

async function getProjectsWithTasklistIds(userId?: number) {
  return prisma.projects.findMany({
    where: userId
      ? {
          project_users: {
            some: { user_id: userId },
          },
        }
      : undefined,
    select: projectListSelect,
    orderBy: { id: "asc" },
  });
}

async function userCanAccessProject(userId: number, projectId: number) {
  const membership = await prisma.project_users.findFirst({
    where: {
      user_id: userId,
      project_id: projectId,
    },
    select: { id: true },
  });
  return Boolean(membership);
}

async function getProjectById(project_id: string, userId?: number) {
  const projectId = parseInt(project_id, 10);
  if (userId && !(await userCanAccessProject(userId, projectId))) {
    return null;
  }

  return prisma.projects.findUnique({
    where: { id: projectId },
    select: projectDetailSelect,
  });
}

async function createProject(projectName: string, user_id?: number) {
  const data: {
    name: string;
    project_users?: { create: { user_id: number }[] };
  } = {
    name: projectName,
  };
  if (user_id) {
    data.project_users = {
      create: [{ user_id }],
    };
  }

  return prisma.projects.create({
    data,
    select: projectListSelect,
  });
}

async function updateProject(project_id: string, projectName: string, userId?: number) {
  const projectId = parseInt(project_id, 10);
  if (userId && !(await userCanAccessProject(userId, projectId))) {
    return null;
  }

  return prisma.projects.update({
    where: { id: projectId },
    data: { name: projectName },
    select: projectListSelect,
  });
}

async function deleteProject(projectId: string, userId?: number): Promise<boolean> {
  const id = parseInt(projectId, 10);
  if (userId && !(await userCanAccessProject(userId, id))) {
    return false;
  }

  await prisma.projects.delete({
    where: { id },
  });
  return true;
}

export {
  getProjectsWithTasklistIds,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  userCanAccessProject,
};
