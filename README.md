# UniSage Web

Frontend for UniSage, an academic knowledge and support platform.

## Stack

- React 19, TypeScript, Vite
- React Router and TanStack Query
- Tailwind CSS 4, shadcn/ui (`radix-vega`), and `next-themes`
- React Hook Form and Zod
- Vitest, Testing Library, and Playwright-ready tooling

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

On PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.

## Commands

```bash
npm run dev
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
```

## Docker image

The `Dockerfile` builds the SPA with Node 24 and the pinned pnpm, then serves
`dist/` from unprivileged nginx on port `8080` (`docker/nginx.conf`).

```bash
docker build -t unisage-web .
docker run --rm -p 8080:8080 unisage-web
```

`VITE_*` values are baked into the bundle at build time, so pass them as build
args (`--build-arg NAME=value`), not as runtime environment variables:

- `VITE_API_BASE_URL` - default `/api/v1/master`
- `VITE_AI_API_BASE_URL` - default `/api/v1/ai`
- `VITE_ENABLE_QUERY_DEVTOOLS` - default `false`

The defaults are relative, so the API must be served from the same origin as
the web app: the ingress routes `/api/v1/master/**` and `/api/v1/ai/**` to the
API Gateway and everything else to this container. nginx does not proxy
`/api` itself; any unknown path, `/api` included, falls back to `index.html`.
Hashed files under `/assets/` are cached as immutable, `index.html` is served
with `no-cache`, and `GET /healthz` returns `200` for probes.

## Foundation routes

- `/login` - sign in (`/auth/login` redirects here for compatibility)
- `/register` - account provisioning guidance (`/auth/register` redirects here)
- `/` - user home
- `/chat` - chat workspace
- `/ingester` - document ingestion dashboard
- `/admin` - System Admin overview

User, ingester, chat, and admin routes require a valid Backend session. The
frontend uses the Backend's `HttpOnly` access and refresh cookies and keeps only
non-secret selected-profile metadata in local storage.

## Scheduled database backups

Backup administration is available to a `SUPER_ADMIN` at `/admin/backups`.
The page shows the latest Full, Differential, Transaction Log (WAL), and Qdrant
snapshot runs; it also supports an immediate backup and the restore workflow.

Configure the automatic schedule under **System settings > Maintenance**:

1. Enable **Automatic backups** (`maintenance.backup.enabled`).
2. Select the Full and Differential frequency and start time.
3. Set the Transaction Log interval and backup retention.
4. Return to `/admin/backups` to check run status, files, and errors.

The backend must run with its Docker `app` profile, or provide PostgreSQL 17
`pg_basebackup`, the WAL archive directory, and the shared restore directory.
See the backend README for the complete infrastructure setup. The frontend can
display and edit the schedule without these dependencies, but backup runs will
fail or be unavailable until the backend infrastructure is configured.

Architecture decisions and the Stitch implementation map live in
`docs/architecture.md` and `docs/route-screen-matrix.md`.

The codebase follows feature-based boundaries: route pages stay thin, business
logic lives under `src/features`, shadcn primitives stay under
`src/components/ui`, and cross-feature components live under
`src/components/shared`.
