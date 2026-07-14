create table if not exists users(
    id uuid primary key default gen_random_uuid(),
    username varchar(255) not null,
    email varchar(255) not null unique,
    profile_picture_url varchar
);

create type auth_provider as enum('password', 'google', 'github', 'apple');

create table if not exists auth_identities(
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(id) on delete cascade,
    auth_provider auth_provider default('password'),
    provider_user_id varchar(255),
    password_hash varchar(60),
    created_at timestamptz default now(),
    
    constraint uq_auth_user unique (auth_provider, provider_user_id)
);

create table if not exists tasks(
    id uuid primary key default gen_random_uuid(),
    id_user uuid not null references users(id) on delete cascade,
    title varchar not null,
    deadline timestamptz not null,
    is_done boolean default false
);