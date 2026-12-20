# Gotta-do List

A todo list app built with Next.js, Prisma, and PostgreSQL. Users can register, log in, and manage their own tasks and projects.

## Stack

- **Next.js 16** (App Router) + React 19
- **Prisma 7** + PostgreSQL
- **Tailwind CSS 4**
- **JWT** (HS256) session cookies via `jose`

## Getting started

```bash
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
```

```bash
npm install
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API

OpenAPI spec: [`oas.yaml`](oas.yaml)

Base URL: `http://localhost:3000/api`

Auth uses an httpOnly access-token cookie (JWT, 15-minute expiry) plus an httpOnly `refresh_token` cookie (3-day expiry). When the access token is invalid, `proxy.ts` refreshes it and the refresh token is rotated only when under 24 hours remain. Logging out revokes all of the user's refresh tokens.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Create account |
| `POST` | `/auth/login` | — | Log in |
| `POST` | `/auth/refresh` | — | Refresh the access token (`refresh_token` cookie) |
| `POST` | `/auth/logout` | ✓ | Log out and revoke all refresh tokens |
| `GET` | `/auth/me` | ✓ | Current user |
| `GET` | `/tasks` | ✓ | List tasks (`?is_done=`, `?id_project=`, `?page=`, `?perPage=`) |
| `POST` | `/tasks` | ✓ | Create task |
| `GET` | `/tasks/{id}` | ✓ | Get task |
| `PATCH` | `/tasks/{id}` | ✓ | Update task |
| `DELETE` | `/tasks/{id}` | ✓ | Delete task |
| `GET` | `/projects` | ✓ | List projects (`?isFavorite=`, `?page=`, `?perPage=`) |
| `POST` | `/projects` | ✓ | Create project |
| `GET` | `/projects/{id}` | ✓ | Get project |
| `PATCH` | `/projects/{id}` | ✓ | Update project |
| `DELETE` | `/projects/{id}` | ✓ | Delete project (unassigns tasks) |

## Project structure

```
app/           # Next.js pages and API routes
components/    # React components
hooks/         # React hooks (useTasks, useProjects, useTaskModal)
lib/           # Client utilities (date helpers)
libs/          # Server utilities (Prisma client, AppError, auth, route-handler)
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
| `npm test` | Run unit and integration tests |
| `npm run test:unit` | Run unit tests (no Docker required) |
| `npm run test:integration` | Run integration tests (requires Docker) |
| `npm run test:watch` | Run Vitest in watch mode |

## Testing

Unit tests live in `__test__/unit` and run without external services. Integration tests live in `__test__/integration`; they start an ephemeral PostgreSQL container with Testcontainers and apply `prisma/schema.prisma`, so Docker must be running. The integration database URL is read from the started container rather than `.env`.
