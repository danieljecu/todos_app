import { Prisma } from "@prisma/client";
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

function toDateOrNull(value?: string | Date | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid due date");
  }
  return date;
}

async function userCanAccessTasklist(
  db: Prisma.TransactionClient | typeof prisma,
  userId: number,
  tasklistId: number
) {
  const list = await db.task_lists.findUnique({
    where: { id: tasklistId },
    select: { project_id: true },
  });
  if (!list?.project_id) return false;

  const membership = await db.project_users.findFirst({
    where: {
      user_id: userId,
      project_id: list.project_id,
    },
    select: { id: true },
  });
  return Boolean(membership);
}

async function getTasksByTasklistId(tasklistId: string | undefined) {
  return prisma.tasks.findMany({
    select: taskSelect,
    where: {
      task_list_id: tasklistId ? { equals: Number(tasklistId) } : undefined,
    },
    orderBy: { id: "asc" },
  });
}

async function getTask(task_id: string) {
  return prisma.tasks.findUnique({
    where: { id: parseInt(task_id, 10) },
    select: taskSelect,
  });
}

async function createTask(
  title: string,
  description: string | undefined,
  due_date: string | Date | null | undefined,
  task_list_id: number,
  task_status_id: number | undefined
) {
  return prisma.tasks.create({
    data: {
      title,
      description: description ?? "",
      due_date: toDateOrNull(due_date),
      created_at: new Date(),
      task_list_id,
      task_status_id: task_status_id ?? 0,
    },
    select: taskSelect,
  });
}

async function updateTaskById(
  task_id: string,
  title: string | undefined,
  description: string | undefined,
  due_date: string | Date | null | undefined,
  task_list_id: number | undefined,
  task_status_id: number | undefined,
  userId?: number
) {
  return prisma.$transaction(async (tx) => {
    const id = parseInt(task_id, 10);
    const existing = await tx.tasks.findUnique({
      where: { id },
      select: { task_list_id: true },
    });
    if (!existing?.task_list_id) return null;
    if (userId && !(await userCanAccessTasklist(tx, userId, existing.task_list_id))) {
      return null;
    }
    if (
      task_list_id !== undefined &&
      task_list_id !== existing.task_list_id &&
      userId &&
      !(await userCanAccessTasklist(tx, userId, task_list_id))
    ) {
      return null;
    }

    return tx.tasks.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(due_date !== undefined ? { due_date: toDateOrNull(due_date) } : {}),
        ...(task_list_id !== undefined ? { task_list_id } : {}),
        ...(task_status_id !== undefined ? { task_status_id } : {}),
      },
      select: taskSelect,
    });
  });
}

async function deleteTaskById(taskId: string, userId?: number) {
  return prisma.$transaction(async (tx) => {
    const id = parseInt(taskId, 10);
    const existing = await tx.tasks.findUnique({
      where: { id },
      select: { task_list_id: true },
    });
    if (!existing?.task_list_id) return null;
    if (userId && !(await userCanAccessTasklist(tx, userId, existing.task_list_id))) {
      return null;
    }
    return tx.tasks.delete({
      where: { id },
    });
  });
}

async function getTasklistIdForTask(taskId: string) {
  const task = await prisma.tasks.findUnique({
    where: { id: parseInt(taskId, 10) },
    select: { task_list_id: true },
  });
  return task?.task_list_id ?? null;
}

export {
  getTasksByTasklistId,
  getTask,
  createTask,
  deleteTaskById,
  updateTaskById,
  getTasklistIdForTask,
};
