import { prisma } from "../utils/db_client";

const taskSelect = {
  id: true,
  title: true,
  description: true,
  due_date: true,
  created_at: true,
  comments: true,
  task_list_id: true,
  task_status_id: true,
} as const;

async function getTasklistById(tasklist_id: number) {
  return prisma.task_lists.findUnique({
    where: { id: tasklist_id },
    select: {
      id: true,
      name: true,
      project_id: true,
      tasks: {
        select: taskSelect,
        orderBy: { id: "asc" },
      },
    },
  });
}

async function createTasklist(project_id: number, name: string) {
  return prisma.task_lists.create({
    data: {
      name,
      project_id,
    },
  });
}

async function deleteTasklist(tasklist_id: number) {
  return prisma.task_lists.delete({
    where: { id: tasklist_id },
  });
}

async function updateTasklist(
  tasklist_id: number,
  name: string,
  project_id?: number
) {
  return prisma.task_lists.update({
    where: { id: tasklist_id },
    data: {
      name,
      ...(project_id ? { project_id } : {}),
    },
  });
}

async function getTasklistsByProjectId(project_id: number) {
  return prisma.task_lists.findMany({
    where: { project_id },
    select: {
      id: true,
      name: true,
      project_id: true,
    },
    orderBy: { id: "asc" },
  });
}

async function getProjectIdForTasklist(tasklist_id: number) {
  const tasklist = await prisma.task_lists.findUnique({
    where: { id: tasklist_id },
    select: { project_id: true },
  });
  return tasklist?.project_id ?? null;
}

export {
  getTasklistsByProjectId,
  getTasklistById,
  createTasklist,
  deleteTasklist,
  updateTasklist,
  getProjectIdForTasklist,
};
