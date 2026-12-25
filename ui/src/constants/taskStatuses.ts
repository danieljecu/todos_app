export enum TaskStatusEnum {
  NotStarted = 0,
  InProgress = 1,
  Completed = 2,
}

export const STATUSES = [
  { id: TaskStatusEnum.NotStarted, name: "Not started" },
  { id: TaskStatusEnum.InProgress, name: "In progress" },
  { id: TaskStatusEnum.Completed, name: "Completed" },
];
