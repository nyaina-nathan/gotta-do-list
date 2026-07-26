export type ListDto = {
  id: string;
  id_user: string;
  title: string;
};

export type CreateListInput = {
  title: string;
};

export type UpdateListInput = {
  title: string;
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
