# Todo List

A todo list app built with Next.js, Prisma, and PostgreSQL. Users can register, log in, and manage their own tasks.

## Stack

- **Next.js 16** (App Router) + React 19
- **Prisma 7** + PostgreSQL
- **Tailwind CSS 4**

## Getting started

```bash
cp .env.example .env
```

```bash
npm install
npx prisma db push
npx prisma generate
```

Copy env vars and set your database URL:

```bash
cp .env.example .env
```

Apply the schema (see `docs/1_db_init.sql` or Prisma migrate), then start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API

OpenAPI spec: [`docs/openapi.yaml`](docs/openapi.yaml)

Base URL: `http://localhost:3000/api`

Auth uses an httpOnly session cookie.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Create account |
| `POST` | `/auth/login` | — | Log in |
| `POST` | `/auth/logout` | ✓ | Log out |
| `GET` | `/auth/me` | ✓ | Current user |
| `GET` | `/tasks` | ✓ | List tasks (`?is_done=`) |
| `POST` | `/tasks` | ✓ | Create task |
| `GET` | `/tasks/{id}` | ✓ | Get task |
| `PATCH` | `/tasks/{id}` | ✓ | Update task |
| `DELETE` | `/tasks/{id}` | ✓ | Delete task |

## Project structure

```
app/           # Next.js pages and routes
docs/          # OpenAPI spec, SQL init
libs/          # Shared utilities (Prisma client, AppError)
prisma/        # Schema and generated client
service/       # Business logic
types/         # Shared TypeScript types
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
