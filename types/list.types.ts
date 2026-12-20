export type ListDto = {
  id: string;
  id_user: string;
  title: string;
  isFavorite: boolean;
};

export type CreateListInput = {
  title: string;
};

export type UpdateListInput = {
  title?: string;
  isFavorite?: boolean;
};

export type SetFavoriteResult = {
  ok: boolean;
  error?: string;
};

export type ListListMeta = {
  page: number;
  perPage: number;
  total: number;
  totalPage: number;
};

export type ListListResult = {
  data: ListDto[];
  meta: ListListMeta;
};
