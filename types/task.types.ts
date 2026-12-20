export type TaskDto = {
  id: string;
  id_user: string;
  title: string;
  deadline: string;
  is_done: boolean;
  id_project: string | null;
  project_title: string | null;
};

export type CreateTaskInput = {
  title: string;
  deadline: string;
  is_done?: boolean;
  id_project?: string | null;
};

export type UpdateTaskInput = {
  title?: string;
  deadline?: string;
  is_done?: boolean;
  id_project?: string | null;
};

export type TaskListMeta = {
  page: number;
  perPage: number;
  total: number;
  totalPage: number;
};

export type TaskListResult = {
  data: TaskDto[];
  meta: TaskListMeta;
};
