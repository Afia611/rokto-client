# Rokto — Client

The Next.js App Router frontend for **Rokto**, a blood donation network. It hosts
Better Auth (email/password, cookie sessions, JWT plugin) and provides the
role-aware workspace for donors, volunteers and administrators.

Phase 1 delivered authentication, the protected dashboard shell, profile
editing and admin user management. Phase 2 added the donation request workflow:
role-specific dashboards, donor request creation and tracking, owner/admin
editing and deletion, volunteer status updates, the admin/volunteer request
queue and the improved All Users directory. Phase 3 adds donor-focused
enhancements on top of that workflow: matching pending requests on the donor
dashboard, a read-only My Donations commitments list with `.ics` calendar
downloads, donor availability and directory consent settings, and
privacy-minimal public request sharing. A homepage, public donor discovery and
payments/funding remain out of scope.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 with shadcn/ui primitives (Radix)
- Better Auth 1.7 with the MongoDB adapter and JWT plugin
- MongoDB Node driver (shared database with the API server)
- React Hook Form + Zod for form validation
- Bundled Bangladesh GeoCode district/upazila data shared with the API
  (legacy storage names preserved for compatibility)
- Fraunces + Manrope variable fonts bundled locally via Fontsource

## Features

- **Registration** — name, email, optional avatar URL, blood group (8 groups),
  district, upazila, password + confirmation. New accounts are always created as
  `role: "donor"` and `status: "active"`, and login/register screens cross-link.
- **Login / logout** — email and password through Better Auth. Sessions live in
  an httpOnly, same-site cookie; no tokens or passwords are written to
  `localStorage` or `sessionStorage`.
- **Protected routes** — every `/dashboard` route is guarded on the server by
  the `(dashboard)` layout. Unauthenticated visitors are redirected to `/login`;
  blocked accounts are sent to `/login?reason=blocked`. Role-restricted pages
  also render a forbidden state and the API re-checks access on every call.
- **Role-aware shell** — persistent desktop sidebar and mobile sheet drawer with
  role-specific navigation and a profile dropdown with sign-out.
  - Donor: Dashboard, My Donation Requests, My Donations, Create Donation
    Request, Profile.
  - Volunteer: Dashboard, All Blood Donation Requests, Profile.
  - Admin: Dashboard, All Users, All Blood Donation Requests, Profile.
- **Role-specific dashboards** (`/dashboard`)
  - Donor: personalized welcome, a matching pending requests section
    (`GET /api/donation-requests/matching`, max 3, same blood group only, own
    requests excluded, same upazila/district prioritized) reusing the shared
    request table with View and Share actions, plus the three newest own
    requests in the shared request table (with "View My All Requests"). The
    recent section is hidden when the donor has no requests; donors without a
    blood group see a prompt to add one. Matching uses the recorded blood group
    only and never claims medical compatibility or eligibility.
  - Admin / volunteer: personalized welcome and three live cards from
    `GET /api/dashboard/stats` — Total Donors (users with role `donor`), Total
    Funding (`0 BDT`; funding is not collected in this phase) and Total Blood
    Donation Requests.
- **My profile** (`/dashboard/profile`) — read-only by default with an Edit
  profile button above the form. Editing enables name, avatar URL (with live
  avatar preview), all 8 blood groups and dependent verified district/upazila
  selectors; email, role and status stay read-only. For donors, two separate
  opt-in toggles control **Available for donation** (`availableForDonation`)
  and **List me in the available donor directory** (`directoryConsent`); both
  default to `false` and are self-reported preferences, never a confirmation of
  medical eligibility. Save calls `PATCH /api/me`, refreshes server data and
  returns to read-only; Cancel discards changes.
- **Create donation request** (`/dashboard/create-donation-request`, donors) —
  React Hook Form + Zod form with read-only requester name/email from the
  account, recipient name, dependent district/upazila selectors, hospital name,
  full address, required blood group, local donation date (`YYYY-MM-DD`) and
  24-hour time (`HH:mm`), and a request message textarea. No status selector:
  new requests always start as `pending`. "Request submit" redirects to My
  Donation Requests after success.
- **My Donation Requests** (`/dashboard/my-donation-requests`, donors) — every
  request the donor created, newest first, using the shared table with
  server-side pagination, status filter (All / Pending / In progress / Done /
  Canceled), skeleton, empty and error states. Changing the filter resets to
  page 1.
- **My Donations** (`/dashboard/my-donations`, donors) — read-only list of
  requests the donor accepted (`GET /api/donation-requests/mine/commitments`),
  newest first, with server-side status filter and pagination. Columns show
  recipient, hospital (with address), location, date, time, blood group and
  status, plus **Add to Calendar** for active commitments, which downloads a
  `.ics` file from `GET /api/donation-requests/mine/commitments/:id/calendar`
  (`Asia/Dhaka` time, hospital location only — no patient or requester
  details). The API projection excludes requester contact info, messages and
  donor fields, and no edit/delete/status controls are offered. Non-donors get
  a forbidden state; 401/403/empty/error states are handled.
- **Shared donation request table** — columns: Recipient name, Recipient
  location (district + upazila), Donation date, Donation time, Blood group,
  Status, Donor information (name and email only while `inprogress`) and
  Actions. Actions are role-aware: View for everyone authorized; Share for
  pending requests; Edit/Delete for the owner or an administrator; Done and
  Cancel only while a request is `inprogress`. Accepting a request never grants
  the accepting donor owner actions. Deletion uses a confirmation dialog; lists
  refresh after every mutation.
- **Request sharing** — pending requests expose a Share action (table rows and
  request details). It uses the native Web Share API when available and falls
  back to copying to the clipboard. The payload contains only blood group,
  district/upazila, donation date and the public URL (`/requests/[id]`) — never
  recipient names, emails, hospital details or request messages.
  `/requests/[id]` is a public, unauthenticated page that renders only the
  privacy-minimal projection from `GET /api/public/donation-requests/:id`
  (blood group, district/upazila and date) and shows a not-found state for
  non-pending or missing requests.
- **Request details** (`/dashboard/donation-request/[id]`) — owner, assigned
  donor, matching donor for pending requests, administrator or volunteer. Shows
  recipient, schedule, hospital, address, message, requester contact, donor
  contact (only while `inprogress`), Share (pending only) and status controls,
  with delete confirmation and 403/404/error states.
- **Edit donation request** (`/dashboard/edit-donation-request/[id]`) — reuses
  the create form pre-filled from the API, keeps requester identity read-only
  and never exposes status/donor fields. Owner and administrator only;
  volunteers are blocked server-side and other donors receive an API 403 state.
- **All Blood Donation Requests** (`/dashboard/all-blood-donation-request`,
  admin + volunteer) — the same shared browser and table across every request.
  Administrators additionally get Edit/Delete; volunteers get view and valid
  status updates only. Loading, empty and error states are shared.
- **All Users** (`/dashboard/all-users`, admin only) — searchable, paginated
  directory with Avatar, Email, Name, Role, Status, Donor availability (self-
  reported availability and directory listing for donors) and Actions columns,
  an Active/Blocked filter and an **Available donors only** filter
  (`available=true`, which the API narrows to active donors who are both
  available and have explicitly consented to directory listing). The
  three-dot row menu offers Block (active accounts),
  Unblock (blocked accounts), Make Volunteer (donors) and Make Admin (donors or
  volunteers) behind confirmation dialogs. Self-changes stay disabled and the
  server's last-active-admin safeguard is unchanged. `/dashboard/users`
  permanently redirects here.
- **Rokto Guide chatbot** — floating, responsive blood donation education
  widget mounted globally from the root layout (public/auth pages and every
  dashboard). Bilingual English/Bangla UI, suggested questions, loading state,
  retry, clear chat, persistent educational/medical disclaimer and a reminder
  not to share personal medical information. Calls the public `POST /api/chat`
  via `publicApiFetch` (no JWT, no cookies, client timeout) and renders replies
  as safe plain text / minimal Markdown without `innerHTML`. When the API is
  unavailable (no `GEMINI_API_KEY`, quota, timeout, network error) it shows a
  clearly labeled **Static FAQ mode** with curated WHO-based answers, source
  links and a "Try AI again" action.
- **Feedback and accessibility** — Sonner toasts for mutations, no `alert()`,
  inline field errors from Zod, keyboard-accessible menus/dialogs, scrollable
  tables on small screens, crimson/warm off-white/charcoal Rokto tokens.
- **Geographic validation** — profile edits and donation request forms/API use
  the supplied Bangladesh GeoCode district/upazila pairs. Legacy
  free-text profile locations remain visible read-only until replaced.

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

`publicApiFetch` is the unauthenticated counterpart used for the public Rokto
Guide chat and the public shared request view (`/requests/[id]`): it never
requests a token, omits cookies (`credentials: "omit"`), enforces an
abort-based timeout and normalizes failures into the same `ApiError` shape.
`apiDownload` uses the same fresh-JWT pattern as `apiFetch` for binary
downloads such as `.ics` calendar files and still surfaces JSON error envelopes.

| Screen / action                | API call                                                                                 |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| Save profile                   | `PATCH /api/me`                                                                          |
| Users list                     | `GET /api/users?search=&role=&status=&available=&page=&limit=`                           |
| Change role                    | `PATCH /api/users/:id/role` with `{ role }`                                              |
| Block/unblock                  | `PATCH /api/users/:id/status` with `{ status }`                                          |
| Dashboard stats                | `GET /api/dashboard/stats`                                                               |
| Donor recent requests          | `GET /api/donation-requests/mine?page=1&limit=3`                                         |
| Matching requests (donor)      | `GET /api/donation-requests/matching`                                                    |
| My donation requests           | `GET /api/donation-requests/mine?page=&limit=&status=`                                   |
| My donation commitments        | `GET /api/donation-requests/mine/commitments?page=&limit=&status=`                       |
| Commitment calendar (.ics)     | `GET /api/donation-requests/mine/commitments/:id/calendar`                               |
| All donation requests (review) | `GET /api/donation-requests/all?page=&limit=&status=`                                    |
| Create donation request        | `POST /api/donation-requests`                                                            |
| Request details / edit source  | `GET /api/donation-requests/:id`                                                         |
| Update donation request        | `PATCH /api/donation-requests/:id`                                                       |
| Delete donation request        | `DELETE /api/donation-requests/:id`                                                      |
| Mark done / cancel             | `PATCH /api/donation-requests/:id/status` with `{ status: "done" \| "canceled" }`        |
| Public shared request (no auth) | `GET /api/public/donation-requests/:id`                                                  |
| Rokto Guide chat (public)      | `POST /api/chat` with `{ messages: [{ role, content }] }` (no auth header)               |

The acceptance endpoint `POST /api/donation-requests/:id/accept` is implemented
and tested on the API server. A donor accepted through that endpoint sees the
request under `/dashboard/my-donations` and in `/dashboard/donation-request/[id]`
as the assigned donor, but never receives requester-only edit, delete or status
controls. A dedicated accept button in the client is not built in this phase.

## Project structure

```
src/
  app/
    (auth)/                     login + register pages (split-screen layout)
    (dashboard)/dashboard/
      page.tsx                  role-specific dashboard (donor matching + recent requests / admin-volunteer stats)
      my-donation-requests/     donor request list (paginated + status filter)
      my-donations/             donor commitments list + .ics calendar downloads
      create-donation-request/  donor create form
      edit-donation-request/[id]/  owner/admin edit form (volunteers blocked)
      donation-request/[id]/    request details for authorized viewers
      all-blood-donation-request/  admin/volunteer review queue
      all-users/                admin user directory
      users/                    legacy path → permanent redirect to /dashboard/all-users
      profile/                  read-only profile with Edit/Save/Cancel
    api/auth/[...all]/          Better Auth route handler
    requests/[id]/              public, unauthenticated shared request summary
    layout.tsx                  fonts, metadata, toaster
    page.tsx                    root redirect based on session
    error.tsx                   route error boundary
    not-found.tsx               404 page
  components/
    auth/                       login form, register form, password input
    brand/                      Rokto mark and lockup
    chat/rokto-guide.tsx        floating Rokto Guide AI/FAQ chat widget
    public/                     public shared request view
    blood-group-picker.tsx      accessible 8-group radio picker
    geography-select-fields.tsx verified district + dependent upazila selects
    dashboard/                  shell, sidebar nav, user menu, profile form,
                                users manager, shared donation request table/browser,
                                matching requests, commitments browser, request
                                form, details, delete dialog, status controls,
                                role dashboards and states
    ui/                         shadcn/ui primitives (incl. textarea, alert-dialog, select)
  hooks/                        sign-out, debounced value, request share
  lib/
    auth.ts                     Better Auth server config
    auth-client.ts              Better Auth browser client
    mongo.ts                    shared MongoClient (globalThis singleton)
    server-env.ts               lazy, validated server env
    session.ts                  getCurrentUser / requireActiveUser guards
    api.ts                      fresh-JWT API helper, publicApiFetch + response types
    chat.ts                     Rokto Guide limits, suggested questions, WHO sources and static FAQ fallback
    share.ts                    privacy-minimal share payload + Web Share/clipboard helper
    validation.ts               Zod schemas for auth, profile and donation request forms
    blood.ts                    blood groups, roles, statuses, labels
    donation.ts                 donation request statuses and labels
    geography.ts                verified district/upazila data and validators
    format.ts                   date/time formatters (incl. timezone-safe local date/time)
    navigation.ts               role-specific navigation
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
- Donation request forms never send requester identity, status, donor fields or
  timestamps. The API derives requester identity from the verified account,
  initializes `pending` server-side, checks ownership/role against fresh database
  rows, and only records donor details through its atomic acceptance endpoint.
- Donor information is displayed only while a request is `inprogress`; the API
  already returns it as `null` for pending, done and canceled requests.
- `availableForDonation` and `directoryConsent` are separate opt-in booleans
  declared in Better Auth `additionalFields` with `defaultValue: false` and
  conservative `=== true` normalization. Availability is self-reported and
  never implies medical eligibility; only active donors with both flags true
  appear under the admin `available=true` directory filter.
- Sharing and the public `/requests/[id]` page only expose blood group,
  district/upazila, donation date and the request id. Commitments are read-only
  and calendar files contain only the appointment schedule and hospital
  location, never patient or contact details.

## Promoting the first administrator

Registration always creates a donor. To create the first admin, register
normally, then run the promote script in `blood-donation-server`:

```bash
npm run promote-admin -- you@example.com
```

Then sign out and back in (or refresh the dashboard) so the updated role is
read from the database. Further role changes can be made from
`/dashboard/all-users` (`/dashboard/users` redirects there).

## Deployment (Vercel)

1. Import the repository with root directory `blood-donation-client`.
2. Set `MONGODB_URI`, `MONGODB_DB_NAME`, `BETTER_AUTH_SECRET`,
   `BETTER_AUTH_URL` (the production origin, e.g. `https://your-app.vercel.app`)
   and `NEXT_PUBLIC_API_URL` (the Render URL of the API server).
3. Use the same `BETTER_AUTH_URL` in `blood-donation-server` and set its
   `CORS_ORIGINS` to include this origin.
4. Because `NEXT_PUBLIC_API_URL` is inlined at build time, set it before
   building and redeploy if it changes.

### Registration photo uploads
Set `IMGBB_API_KEY` in the client server environment (.env.local locally; Vercel environment variables when deployed). Registration uploads optional JPEG, PNG or WebP photos up to 2 MB through the same-origin Next.js route. Never commit the real key. Photos are hosted by ImgBB. Registration uses the same district/upazila dataset as the dashboard and validates the pair on sign-up.

### Public pages
The homepage, /search and /donation-requests are public. Full donation details require an active account; only donors can accept. Donor search requires explicit consent and omits email. Set ROKTO_CONTACT_PHONE in .env.local and in the deployed client environment to display a real contact number. Messages are delivered to the administrator inbox at /dashboard/contact-inbox.

### Funding and analytics
/funding requires an active account and displays only verified sandbox contributions. The Give fund dialog starts a hosted SSLCOMMERZ test checkout through the Express API; no real money is collected. Admin and volunteer dashboards show verified funding totals and daily, weekly and monthly request counts.

### Donor search PDF
After submitting a donor search with matching results, select **Save results as PDF** and choose Save as PDF in the browser print dialog. The export includes only the displayed page of consenting donors, without avatars, emails or phone numbers. Availability is self-reported and may change.

### Homepage imagery
The homepage uses a locally bundled AI-generated illustrative photograph (not a real patient or donor photo), with responsive image sizing, a reduced-motion-aware entrance, blood-group shortcuts, and donation coordination steps.

### Bangladesh GeoCode data
Location options and validation use the assignment-supplied [Bangladesh GeoCode](https://github.com/nuhil/bangladesh-geocode) JSON snapshot (64 districts and 497 upazila rows). Stable internal values preserve earlier Rokto records; updated source labels are shown in dropdowns, with one corrected district typo. Mokamtola is retained as a clearly labeled legacy location for existing records. The two new Thakurgaon entries have no BBS code in the supplied dataset; the app includes them as supplied, without claiming independent official verification. No database migration is required for values previously selected in Rokto. See `GEOCODE-LICENSE.txt`. Both repositories bundle the same data; no runtime geography service is called.
