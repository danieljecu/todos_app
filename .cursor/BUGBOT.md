# Bugbot review guide for todos_app

Review pull requests against the live Todos product: a React UI, Express/Prisma API, and Postgres schema for users, projects, lists, and tasks.

## Auth and security
- Protected routes (`/project`, `/task`, `/user`) must reject missing or invalid JWTs with 401.
- Login and register responses must never include password hashes or other secrets.
- `GET /user` must return only the authenticated user, never the full user table.
- Authorization is per user: project, list, and task reads/writes must check `project_users` membership. Guessing another user's ids should 404.
- Validation errors should be 400 with a readable message. Do not leak raw Prisma/database errors to clients.
- Access tokens stay short-lived; refresh uses the refresh secret. Production must require `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and `CORS_ORIGIN`.

## Prisma and Postgres
- Queries that load projects, lists, or tasks must be scoped to the current user. Avoid unfiltered `findMany()` on tenant data.
- Prefer Prisma query APIs over string-built SQL. If raw SQL is required, use parameterized queries only.
- Deletes of projects or lists must not leave orphans; schema cascades should stay aligned between Flyway SQL and Prisma.
- Empty collections return `200` and `[]`, not `204` or `404`.
- Seed SQL in `Migrations/seed` must stay valid and reset serial sequences after explicit ids.

## React state and accessibility
- Session restore depends on both a stored token and a stored user. Logout must clear both.
- Forms need labels, keyboard submit, and visible validation/error text. Do not rely on `alert()` or silent `console.log` failures.
- Destructive actions (delete project/list/task) need confirmation.
- Icon-only buttons need accessible names. Dialogs must be dismissible with Escape and restore focus.
- Loading and empty states should be explicit; failed requests should surface an error, not a blank screen.

## Mobile layout
- Core flows (auth, projects, lists, tasks) must work at ~390px width without horizontal scrolling.
- Tap targets should be at least 44px. Primary actions must remain reachable without hover.
- Project navigation on small screens should stay usable (selector or stacked list), and task create/edit forms should stack vertically.
