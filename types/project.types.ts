export type ProjectDto = {
  id: string;
  id_user: string;
  title: string;
  isFavorite: boolean;
};

export type CreateProjectInput = {
  title: string;
};

export type UpdateProjectInput = {
  title?: string;
  isFavorite?: boolean;
};

export type SetFavoriteResult = {
  ok: boolean;
  error?: string;
};

export type ProjectListMeta = {
  page: number;
  perPage: number;
  total: number;
  totalPage: number;
};

export type ProjectListResult = {
  data: ProjectDto[];
  meta: ProjectListMeta;
};
