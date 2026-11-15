-- Active: 1793448977537@@127.0.0.1@5432@gotta_do@public
create table if not exists refresh_tokens(
    id uuid primary key default gen_random_uuid(),
    id_user uuid not null references users(id) on delete cascade on update no action,
    token_hash varchar(64) not null unique,
    expires_at timestamptz not null,
    revoked_at timestamptz,
    created_at timestamptz not null default now()
);

create index if not exists refresh_tokens_id_user_idx on refresh_tokens(id_user);
