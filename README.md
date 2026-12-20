# Rokto — Client

The Next.js App Router frontend for **Rokto**, a blood donation network. It hosts
Better Auth (email/password, cookie sessions, JWT plugin) and provides the
role-aware workspace for donors, volunteers and administrators.

Part of Phase 1: authentication, protected dashboard, profile management and
admin user management. Blood donation requests and content management are
intentionally out of scope for now.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 with shadcn/ui primitives (Radix)
- Better Auth 1.7 with the MongoDB adapter and JWT plugin
- MongoDB Node driver (shared database with the API server)
- React Hook Form + Zod for form validation
- Fraunces + Manrope variable fonts bundled locally via Fontsource

## Features

- **Registration** — name, email, optional avatar URL, blood group (8 groups),
  district, upazila, password + confirmation. New accounts are always created as
  `role: "donor"` and `status: "active"`.
- **Login / logout** — email and password through Better Auth. Sessions live in
  an httpOnly, same-site cookie; no tokens or passwords are written to
  `localStorage` or `sessionStorage`.
- **Protected routes** — `/dashboard`, `/dashboard/profile` and
  `/dashboard/users` are guarded on the server. Unauthenticated visitors are
  redirected to `/login`; blocked accounts are sent back to `/login?reason=blocked`.
- **Role-aware shell** — sidebar + mobile sheet navigation changes with the
  role, with a profile dropdown and sign-out control.
- **Overview** — profile snapshot, account status, and role-specific guidance
  (volunteer notes, donor tips, admin shortcut to user management).
- **My profile** — edit name, avatar URL, blood group, district and upazila via
  `PATCH /api/me`; email, role and status are read-only.
- **Admin user management** — search, filter by role/status, paginate, change
  roles and block/unblock accounts. Self role changes and self-blocking are
  disabled in the UI and rejected by the server. Includes loading skeletons,
  empty, error and forbidden states.

## Getting started

### 1. Prerequisites

- Node.js 20.19+ (built and verified on Node 22)
- A MongoDB connection string (Atlas or local) shared with
  [`blood-donation-server`](../blood-donation-server)
- The API server running (default `http://localhost:5000`)

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in the values:

| Variable              | Scope             | Notes                                                                                     |
| --------------------- | ----------------- | ----------------------------------------------------------------------------------------- |
| `MONGODB_URI`         | server only       | MongoDB connection string. Same value as the API server.                                  |
| `MONGODB_DB_NAME`     | server only       | Database name. Must match the API server exactly.                                         |
| `BETTER_AUTH_SECRET`  | server only       | Random secret, at least 32 characters (`openssl rand -base64 32`).                        |
| `BETTER_AUTH_URL`     | server only       | Origin of this app, no trailing slash (e.g. `http://localhost:3000`). Becomes JWT `iss`/`aud`. |
| `NEXT_PUBLIC_API_URL` | browser + server  | Base URL of the API server (e.g. `http://localhost:5000`). Never put secrets in `NEXT_PUBLIC_*`. |

`BETTER_AUTH_SECRET` must stay stable across restarts: it signs sessions and
encrypts the JWT signing keys stored in the shared `jwks` collection.

### 3. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Better Auth endpoints are served same-origin at
`/api/auth/*` (JWKS at `/api/auth/jwks`).

### Scripts

```bash
npm run dev        # start the development server
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm run build      # production build
npm run start      # serve the production build
```

## How the client talks to the API

`src/lib/api.ts` implements `apiFetch`. For **every** request it:

1. Calls `GET /api/auth/token` (same-origin, authenticated by the session
   cookie, `cache: "no-store"`) to mint a fresh short-lived JWT.
2. Sends it to `NEXT_PUBLIC_API_URL` as `Authorization: Bearer <token>`.
3. Normalizes failures into an `ApiError` with the server's `status`, `code`
   and `details`.

No JWT is ever cached, persisted or exposed outside that request.

| Screen         | API call                                                                 |
| -------------- | ------------------------------------------------------------------------ |
| Save profile   | `PATCH /api/me`                                                          |
| Users list     | `GET /api/users?search=&role=&status=&page=&limit=`                      |
| Change role    | `PATCH /api/users/:id/role` with `{ role }`                              |
| Block/unblock  | `PATCH /api/users/:id/status` with `{ status }`                          |

## Project structure

```
src/
  app/
    (auth)/             login + register pages (split-screen layout)
    (dashboard)/        protected dashboard, profile, users pages
    api/auth/[...all]/  Better Auth route handler
    layout.tsx          fonts, metadata, toaster
    page.tsx            root redirect based on session
    error.tsx           route error boundary
    not-found.tsx       404 page
  components/
    auth/               login form, register form, password input
    brand/              Rokto mark and lockup
    dashboard/          shell, sidebar nav, user menu, profile form, users manager
    ui/                 shadcn/ui primitives
  hooks/                sign-out, debounced value
  lib/
    auth.ts             Better Auth server config
    auth-client.ts      Better Auth browser client
    mongo.ts            shared MongoClient (globalThis singleton)
    server-env.ts       lazy, validated server env
    session.ts          getCurrentUser / requireActiveUser guards
    api.ts              fresh-JWT API helper
    validation.ts       Zod schemas for all forms
    blood.ts            blood groups, roles, statuses, labels
    navigation.ts       role-specific navigation
```

## Security model

- `role` and `status` are declared with `input: false` in Better Auth and
  force-set in a `user.create.before` hook, so clients cannot assign them
  during registration or profile updates.
- A `session.create.before` hook refuses to issue sessions to blocked or
  missing accounts.
- `cookieCache` is disabled, so each server render reads the current user from
  MongoDB rather than trusting stale role/status data.
- The Express API re-verifies every JWT against this app's JWKS and reloads the
  user from the shared database on each request; the client-side guards are for
  experience, not the security boundary.

## Promoting the first administrator

Registration always creates a donor. To create the first admin, register
normally, then run the promote script in `blood-donation-server`:

```bash
npm run promote-admin -- you@example.com
```

Then sign out and back in (or refresh the dashboard) so the updated role is
read from the database. Further role changes can be made from
`/dashboard/users`.

## Deployment (Vercel)

1. Import the repository with root directory `blood-donation-client`.
2. Set `MONGODB_URI`, `MONGODB_DB_NAME`, `BETTER_AUTH_SECRET`,
   `BETTER_AUTH_URL` (the production origin, e.g. `https://your-app.vercel.app`)
   and `NEXT_PUBLIC_API_URL` (the Render URL of the API server).
3. Use the same `BETTER_AUTH_URL` in `blood-donation-server` and set its
   `CORS_ORIGINS` to include this origin.
4. Because `NEXT_PUBLIC_API_URL` is inlined at build time, set it before
   building and redeploy if it changes.
