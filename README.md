# App Tracker

**A focused tracker for internship and job applications.**

Students applying for internships spread their applications across many
portals: LinkedIn, Internshala, Superset, Naukri, company career sites,
referrals. Each portal has its own dashboard, statuses live in emails, and
online-assessment deadlines are easy to miss. App Tracker puts every
application, its current status and its next deadline in one place, and makes
what's **due soon** or **overdue** impossible to overlook.

> **Live demo:** https://application-tracker-mauve-tau.vercel.app
> · API: https://app-tracker-api-n2wc.onrender.com/health
>
> The API runs on Render's free tier and sleeps when idle, so the first load
> can take up to a minute.

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [API reference](#api-reference)
- [Design decisions](#design-decisions)
- [Known limitations](#known-limitations)
- [Future improvements](#future-improvements)
- [AI development experience](#ai-development-experience)

## Features

- **One list for every portal.** Company, role, source, status, deadline, link
  and notes for each application.
- **Stats at a glance:** Total, Active, Interviews, Offers, **Due soon** and
  **Overdue**. The last two are highlighted whenever they're above zero.
- **Deadline awareness.** Deadlines show the absolute local date/time plus
  relative text ("in 5 hours", "tomorrow", "2 days ago"). Rows within 48 hours
  are amber and labelled _Due soon_; past deadlines are red and labelled
  _Overdue_. The labels are text, so color is never the only signal. Only
  in-flight statuses (Applied, Assessment, Interview) can be due soon or
  overdue; an old deadline on an Offer or Rejected application isn't nagging.
- **Search, filter, sort.** Company search (debounced 300 ms), status filter,
  and sorting by newest, oldest, deadline soonest or deadline latest.
  Applications without a deadline always sort last.
- **Quick status change.** Each row's status badge is also a dropdown, so you
  can move an application to "Interview" in one click.
- **Add / edit form** with client validation that mirrors the server's rules,
  inline errors, server validation errors mapped back onto fields, and the
  submit button disabled while saving. Deadlines are entered in your local
  timezone.
- **Safe deletes** with a confirmation dialog.
- **Feedback everywhere:** loading skeletons, an empty state, a "no results"
  state with "Clear filters", an error banner with Retry, and toasts for every
  create/update/delete success or failure.
- **Responsive:** a table on desktop, cards on mobile.
- **Accessible:** labelled inputs, focus moved into and trapped inside
  dialogs (restored on close), Escape to close, `aria-label`s on icon-only
  buttons, `aria-invalid`/`aria-describedby` on invalid fields, live-region
  toasts, and `prefers-reduced-motion` respected.

## Screenshots

| Desktop                                         | Mobile                                        |
| ----------------------------------------------- | --------------------------------------------- |
| ![Dashboard on desktop](docs/screenshots/dashboard-desktop.png) | ![Dashboard on mobile](docs/screenshots/dashboard-mobile.png) |

| Add / edit form                             | Delete confirmation                               |
| ------------------------------------------- | ------------------------------------------------- |
| ![Add application form](docs/screenshots/form.png) | ![Delete confirmation](docs/screenshots/delete-confirm.png) |

## Tech stack

| Layer   | Choices                                                                    |
| ------- | -------------------------------------------------------------------------- |
| Client  | React 19, Vite, Tailwind CSS v4. No UI component library.                  |
| Server  | Node.js (≥ 20), Express 4, Mongoose 8, zod, cors, morgan (dev only)        |
| Data    | MongoDB (Atlas in production)                                              |
| Testing | Jest + Supertest + mongodb-memory-server (server); Vitest + React Testing Library + jsdom (client) |
| Tooling | ESLint (flat config) + Prettier in both packages                           |
| Deploy  | Render (API), Vercel (client), MongoDB Atlas                               |

## Architecture

```
app-tracker/
├── package.json            # root scripts: test, lint, build, seed, dev:*
├── render.yaml             # Render Blueprint for the API
├── DEPLOY.md               # step-by-step Atlas / Render / Vercel guide
├── server/                 # Express API (CommonJS)
│   ├── src/
│   │   ├── app.js          # builds the Express app (no listen, no DB): imported by tests
│   │   ├── server.js       # entry point: env, DB connect, listen, graceful shutdown
│   │   ├── config/cors.js  # CLIENT_ORIGIN → allowed origins
│   │   ├── routes/         # URL → middleware chain → controller
│   │   ├── middleware/     # validate (zod), validateObjectId, asyncHandler, errorHandler
│   │   ├── validation/     # zod schemas for create / update / list query
│   │   ├── controllers/    # request handlers (list, stats, getOne, create, update, remove)
│   │   └── models/         # Mongoose Application model + enums
│   ├── scripts/seed.js     # sample data with deadlines relative to now
│   └── tests/              # Jest + Supertest against an in-memory MongoDB
└── client/                 # React SPA (ES modules)
    ├── vercel.json         # Vercel build + SPA rewrites
    └── src/
        ├── App.jsx         # thin: providers + page
        ├── pages/          # Dashboard.jsx: page composition and mutation → toast wiring
        ├── components/     # list, stats, toolbar, form modal, confirm dialog, Modal, toasts
        ├── hooks/          # useApplications (data + filters), useNow (minute tick)
        ├── api/            # fetch wrapper + typed-ish endpoint functions
        ├── utils/          # deadline logic, datetime-local conversion, form validation
        └── constants/      # enums mirrored from the server, status colors, sort options
```

### Request flow

```
Browser (React)
  └─ Dashboard → useApplications → api/applications.js → apiFetch()
        │  fetch(`${VITE_API_URL}/api/applications?status=…&q=…&sort=…`)
        ▼
Express app (server/src/app.js)
  trust proxy → morgan (dev) → cors(CLIENT_ORIGIN) → express.json()
  └─ /api/applications router
       ├─ validateObjectId          (for /:id routes → 400 on a bad id)
       ├─ validate(zodSchema)       (400 { error, details: [{ field, message }] })
       └─ controller (asyncHandler) → Mongoose model → MongoDB
  └─ 404 handler → central errorHandler → { error, details? }
        │
        ▼
apiFetch throws Error{ message, status, details } on non-2xx
  → form maps details onto fields, Dashboard shows a toast / error banner
```

## Getting started

**Prerequisites:** Node.js ≥ 20 and a MongoDB connection string (a local
`mongod`, Docker `mongo`, or a free Atlas cluster; see [DEPLOY.md](DEPLOY.md)).

```bash
# 1. Install both packages
npm run install:all

# 2. Configure the server
cp server/.env.example server/.env
#    then set MONGODB_URI in server/.env

# 3. (Optional) load sample data
npm run seed

# 4. Run the API (http://localhost:5000) and the client (http://localhost:5173)
npm run dev:server    # terminal 1
npm run dev:client    # terminal 2
```

In development the client needs no configuration. The Vite dev server proxies
`/api` and `/health` to `http://localhost:5000`, so requests are same-origin
and CORS doesn't come into play. (Set `API_PROXY_TARGET` to proxy elsewhere.)

## Environment variables

**`server/.env`** (see `server/.env.example`)

| Variable        | Required | Default                                         | Description                                                                 |
| --------------- | -------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `MONGODB_URI`   | yes      | n/a                                             | MongoDB connection string. The server exits on startup if it's missing.     |
| `PORT`          | no       | `5000`                                          | HTTP port (Render sets this automatically).                                 |
| `CLIENT_ORIGIN` | in prod  | `http://localhost:5173`, `http://127.0.0.1:5173` | Comma-separated origins allowed by CORS. A warning is logged in production if unset. |
| `NODE_ENV`      | no       | n/a                                             | `production` hides internal error details and disables request logging. Jest sets `test`. |

**`client/.env`** (see `client/.env.example`)

| Variable       | Required | Default | Description                                                                 |
| -------------- | -------- | ------- | --------------------------------------------------------------------------- |
| `VITE_API_URL` | in prod  | empty   | API base URL, e.g. `https://app-tracker-api.onrender.com`. Empty = same origin (dev proxy). Baked in at build time. |

## Scripts

From the repo root:

| Command               | What it does                                           |
| --------------------- | ------------------------------------------------------ |
| `npm run install:all` | `npm install` in `server/` and `client/`               |
| `npm run dev:server`  | API with nodemon on :5000                              |
| `npm run dev:client`  | Vite dev server on :5173                               |
| `npm test`            | Server (Jest) then client (Vitest) test suites         |
| `npm run lint`        | ESLint in both packages                                |
| `npm run build`       | Production build of the client into `client/dist`      |
| `npm run seed`        | Insert 8 sample applications (only into an empty DB)   |

Per package: `npm run format` / `format:check` (Prettier), `npm run test:watch`
(client).

### Seeding

```bash
npm run seed                       # seeds only if the collection is empty
npm run seed -- --reset            # deletes all applications, then seeds
```

The 8 samples cover every status, with one Assessment **due in 20 hours**
(due soon) and one Applied deadline **2 days ago** (overdue). Deadlines are
computed relative to the moment you run the script, so the highlights always
show up. The script refuses to touch a non-empty database unless `--reset` is
passed, so it can't wipe real data by accident.

### Testing

```bash
npm test
```

- **Server (32 tests):** every endpoint through Supertest against an
  in-memory MongoDB: CRUD, 400/404 paths, filtering, search, both deadline
  sorts (no-deadline last), stats (due soon / overdue only count in-flight
  statuses), clearing fields with `null`, rejecting offset-less deadlines,
  CORS origins, and production error masking.
- **Client (68 tests):** runs with `TZ=Asia/Kolkata` (set in `vite.config.js`)
  so date logic is tested against a real, half-hour, non-UTC offset:
  `getDeadlineState` boundaries, relative formatting across IST midnight,
  datetime-local ⇄ UTC conversion, form validation and payload building, the
  form component (inline errors, focus, server error mapping, disabled while
  saving, Escape), the dashboard rendering rows / empty / no-results / error +
  retry from a mocked API, and the fetch wrapper.

## API reference

Base path: `/api/applications`. All bodies are JSON. Errors always have the
shape `{ "error": string, "details"?: [{ "field", "message" }] }`.

### The Application object

| Field       | Type                    | Notes                                                                                  |
| ----------- | ----------------------- | -------------------------------------------------------------------------------------- |
| `_id`       | string                  | MongoDB ObjectId                                                                        |
| `company`   | string                  | required, trimmed, 1–100 chars                                                          |
| `role`      | string                  | required, trimmed, 1–100 chars                                                          |
| `source`    | enum                    | `LinkedIn`, `Internshala`, `Superset`, `Naukri`, `Company site`, `Referral`, `Other` (default) |
| `status`    | enum                    | `Applied` (default), `Assessment`, `Interview`, `Offer`, `Rejected`, `Ghosted`          |
| `deadline`  | ISO-8601 string         | optional; **must include a timezone offset** (`Z` or `+05:30`); stored as UTC          |
| `link`      | string                  | optional; must be an absolute `http(s)` URL (`javascript:` etc. rejected)              |
| `notes`     | string                  | optional; ≤ 1000 chars                                                                  |
| `createdAt` | ISO-8601 string         | set by the server                                                                       |
| `updatedAt` | ISO-8601 string         | set by the server                                                                       |

### `GET /health`

```http
GET /health
```

```json
200 OK
{ "status": "ok" }
```

### `GET /api/applications`

Query parameters (all optional):

| Param    | Values                                                    | Default      |
| -------- | --------------------------------------------------------- | ------------ |
| `status` | one of the status enum values                             | all          |
| `q`      | case-insensitive substring of `company`; trimmed, ≤ 100 chars, regex-escaped | none |
| `sort`   | `-createdAt`, `createdAt`, `deadline`, `-deadline`        | `-createdAt` |

```http
GET /api/applications?status=Assessment&q=goo&sort=deadline
```

```json
200 OK
[
  {
    "_id": "6650f1c2a1b2c3d4e5f60718",
    "company": "Google",
    "role": "Software Engineering Intern",
    "source": "Company site",
    "status": "Assessment",
    "deadline": "2026-12-11T10:42:00.000Z",
    "link": "https://careers.google.com/",
    "notes": "Online assessment: 2 DSA questions, 90 minutes.",
    "createdAt": "2026-12-10T14:42:00.000Z",
    "updatedAt": "2026-12-10T14:42:00.000Z",
    "__v": 0
  }
]
```

### `GET /api/applications/stats`

```json
200 OK
{
  "total": 8,
  "byStatus": { "Applied": 2, "Assessment": 2, "Interview": 1, "Offer": 1, "Rejected": 1, "Ghosted": 1 },
  "active": 5,
  "dueSoon": 1,
  "overdue": 1
}
```

`active` counts Applied + Assessment + Interview. `dueSoon` counts active
applications with a deadline in the next 48 hours; `overdue` counts active
applications whose deadline has passed.

### `GET /api/applications/:id`

`200` with the application, `404 { "error": "Application not found" }`, or
`400 { "error": "Invalid id" }` for a malformed id.

### `POST /api/applications`

```http
POST /api/applications
Content-Type: application/json

{
  "company": "Razorpay",
  "role": "Backend Intern",
  "source": "Internshala",
  "deadline": "2026-12-20T18:30:00+05:30",
  "link": "https://razorpay.com/jobs/"
}
```

```json
201 Created
{
  "_id": "6650f1c2a1b2c3d4e5f60720",
  "company": "Razorpay",
  "role": "Backend Intern",
  "source": "Internshala",
  "status": "Applied",
  "deadline": "2026-12-20T13:00:00.000Z",
  "link": "https://razorpay.com/jobs/",
  "createdAt": "2026-12-10T14:45:00.000Z",
  "updatedAt": "2026-12-10T14:45:00.000Z",
  "__v": 0
}
```

Validation failure (unknown keys are rejected too):

```json
400 Bad Request
{
  "error": "Validation failed",
  "details": [
    { "field": "company", "message": "Required" },
    { "field": "deadline", "message": "deadline must be an ISO-8601 date-time with a timezone" }
  ]
}
```

### `PATCH /api/applications/:id`

Partial update; at least one field. Send `null` for `deadline`, `link` or
`notes` to clear it.

```http
PATCH /api/applications/6650f1c2a1b2c3d4e5f60720
Content-Type: application/json

{ "status": "Interview", "deadline": null }
```

```json
200 OK
{ "_id": "6650f1c2a1b2c3d4e5f60720", "company": "Razorpay", "status": "Interview", "...": "..." }
```

`400` for an empty body / invalid fields / bad id, `404` if it doesn't exist.

### `DELETE /api/applications/:id`

`204 No Content`, or `404` / `400` as above.

## Design decisions

- **CommonJS on the server.** Jest's ESM support is still experimental; with
  CommonJS, Jest, Supertest and mongodb-memory-server work with zero
  transform config. The client uses ES modules as Vite expects.
- **`app.js` / `server.js` split.** `app.js` builds and exports the Express
  app without connecting to a database or listening; `server.js` loads env,
  connects to MongoDB and listens. Tests import `app` directly and run it
  against an in-memory MongoDB with Supertest: no ports, no real database.
- **zod validation middleware.** `validate(schema, source)` parses `req.body`
  or `req.query`, replaces it with the parsed value (trimmed strings, Dates,
  defaults) and returns a uniform `400 { error, details: [{ field, message }] }`.
  Controllers only ever see valid input. Mongoose schema validation remains
  as a second line of defence.
- **Central error handler.** Controllers are wrapped in `asyncHandler` so
  rejected promises reach one `errorHandler`. It maps Mongoose validation and
  cast errors and malformed JSON to 400s, and in production replaces 5xx
  messages with a generic one (while still logging them) so internals never
  leak.
- **Timezones: UTC on the wire, local in the UI.** The `datetime-local`
  input is interpreted in the user's timezone and converted to a UTC ISO
  string before sending; the server **requires** an explicit offset, so a
  naive `"2026-03-11T10:00"` can't be silently read in the server's timezone
  (UTC on Render) and shifted by 5h30m for an IST user. Relative text counts
  _calendar_ days in the user's timezone, so at 23:00 a deadline at 01:00 the
  day after tomorrow says "in 2 days", not "tomorrow".
- **Same "due soon / overdue" rule on both sides.** Only Applied, Assessment
  and Interview can be due soon (≤ 48 h) or overdue. The server computes the
  counts for the stats row; the client computes per-row state from the same
  rule (`utils/deadline.js` mirrors `ACTIVE_STATUSES`).
- **PATCH sends only what changed.** The edit form diffs against the
  original, and a cleared optional field is sent as `null`, which the server
  turns into `$unset` (storing `null` would trip the URL validator).
- **Status badge = status dropdown.** A native `<select>` styled as the
  colored pill gives one-click status changes that are keyboard- and
  screen-reader-friendly, without a custom listbox. Amber and red aren't used
  for in-flight statuses so they stay reserved for deadline warnings.
- **No-deadline items sort last** for both deadline sorts. MongoDB orders
  missing values first; the list is unpaginated, so a stable in-memory
  partition is simpler than an aggregation pipeline. Ties are broken by `_id`
  (insertion order): the seeded rows share one `createdAt`.
- **Data fetching in one hook.** `useApplications` owns list + stats, filters,
  loading/error, a 300 ms search debounce, and a request counter that drops
  out-of-order responses. Mutations refetch both list and stats, so the
  server stays the single source of truth for counts and ordering.
- **Dev proxy instead of dev CORS.** Vite proxies `/api` to the API, so local
  development needs no env vars. CORS is only configured for the real
  deployed origin (`CLIENT_ORIGIN`).
- **Deploy-friendly server:** `PORT` from env, `trust proxy` for Render's
  load balancer, a `/health` endpoint for health checks, and graceful
  shutdown on `SIGTERM` (Render redeploys).
- **No UI library.** Modal (focus trap, Escape, focus restore, scroll lock),
  toasts and icons are small in-house components: fewer dependencies, and
  every accessibility behaviour is visible in the code.

## Known limitations

- **No authentication; single user.** Anyone with the URL can read and
  change the data. Fine for a personal demo, not for real users.
- **No pagination.** The list returns every matching application; fine for
  the hundreds a student might track, not for thousands.
- **Search covers company only**, not role or notes.
- **Stats aren't filtered.** They always describe all applications, not the
  current search/filter.
- **Relative times tick once a minute**, and server-computed stats refresh
  only on the next fetch or mutation.
- **No offline support or optimistic updates.** Every change waits for the
  server and then refetches.
- **Free-tier hosting cold starts.** The Render free plan sleeps when idle, so
  the first load can take up to about a minute.

## Future improvements

- Authentication (e.g. email magic link or OAuth) with per-user data.
- Reminders: email or push notifications before deadlines.
- Multiple dated events per application (OA, interview rounds) instead of a
  single deadline, with a status history timeline.
- Pagination or infinite scroll; search across role and notes; stats that
  follow the active filters.
- Optimistic status changes with rollback.
- Kanban view grouped by status, with drag and drop.
- CSV import/export, and a browser extension to capture postings from portals.
- End-to-end tests (Playwright) and CI running lint + tests on every push.

## AI development experience

**Code0** (a VS Code extension that uses Claude Code as its agent) was used
for:

1. **Scaffolding the monorepo** via its plan-review mode. The plan chose
   CommonJS on the server for Jest compatibility and split `app.js` /
   `server.js` for testability.
2. **The backend:** the Application model, zod validation, the CRUD + stats
   API, and its tests.
3. **The client's data layer** (the `api` module, the `useApplications` hook,
   the deadline utilities) and **shared components** (`Modal`,
   `ToastProvider`, constants).

Code0 became unstable partway through the frontend: an OAuth session expired,
and Coffee Mode didn't apply to an already-approved plan. So the remaining
UI, the client tests, the hardening pass and the documentation were completed
with the **Claude Code CLI** directly.

**What I did and verified myself**

- **Read and verified most of the code** written in the Claude Code CLI
  phase: the UI components, the client tests, and the hardening fixes to
  the server and client.
- **Tested every flow by hand, locally and on my phone:** adding, editing,
  quick status changes and deleting applications; search, filtering and
  sorting; the empty, no-results and error states; and the due-soon /
  overdue highlighting.
- **Deployed it myself:** set up the MongoDB Atlas cluster, database user and
  network access; deployed the API on Render from the Blueprint and
  configured its environment variables; deployed the client on Vercel with
  `client` as the root directory and `VITE_API_URL` pointing at the API.
- **Fixed the production CORS configuration:** the live site couldn't reach
  the API until I corrected `CLIENT_ORIGIN` on Render to the exact Vercel
  origin.
- **Seeded the production database** with the sample data and pushed every
  commit.