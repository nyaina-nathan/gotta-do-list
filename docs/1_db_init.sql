create table if not exists users(
    id uuid primary key default gen_random_uuid(),
    username varchar(255) not null,
    email varchar(255) not null unique,
    profile_picture_url varchar,
    password_hash varchar(60) not null
);

create table if not exists projects(
    id uuid primary key default gen_random_uuid(),
    id_user uuid not null references users(id) on delete cascade on update no action,
    title varchar(255) not null,
    unique (id_user, title)
);

create table if not exists tasks(
    id uuid primary key default gen_random_uuid(),
    id_user uuid not null references users(id) on delete cascade on update no action,
    title varchar not null,
    deadline timestamptz not null,
    is_done boolean default false,
    id_project uuid references projects(id) on delete set null on update no action
);
