export default interface ITaskDetails {
  id: number;
  title: string;
  description: string;
  due_date: string | null;
  created_at: string | null;
  comments?: string | null;
  task_list_id: number;
  task_status_id: number;
}
