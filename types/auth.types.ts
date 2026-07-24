export type UserDto = {
  id: string;
  username: string;
  email: string;
  profile_picture_url: string | null;
};

export type RegisterInput = {
  username: string;
  email: string;
  password: string;
  profile_picture_url?: string;
};

export type LoginInput = {
  email: string;
  password: string;
};
