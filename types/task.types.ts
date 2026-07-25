export type TaskDto = {
  id: string;
  id_user: string;
  title: string;
  deadline: string;
  is_done: boolean;
};

export type CreateTaskInput = {
  title: string;
  deadline: string;
  is_done?: boolean;
};

export type UpdateTaskInput = {
  title?: string;
  deadline?: string;
  is_done?: boolean;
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
