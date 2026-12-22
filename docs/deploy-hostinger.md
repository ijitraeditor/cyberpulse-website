# Deploying CyberPulse to Hostinger (runbook DRAFT)

Status: DRAFT. The Hostinger plan and domain are not purchased yet, so the spike
(Launch 1, Task 3, steps 3-4) has not been run. Everything marked
`TODO (verify on Hostinger)` can only be confirmed in the live hPanel. Fill these in
during the spike and remove the markers.

## 1. What the spike must prove

1. A Node.js web app for **staging** (`staging.<domain>`) builds and starts.
2. `curl https://staging.<domain>/api/health` returns `{"ok":true,"db":true}`.
3. Migrations and seed run against the staging DB.
4. A test file in `UPLOAD_DIR` survives a redeploy.

If uploads do not survive a redeploy, or Node memory blocks `next build`, **stop and
report to the organizer** before continuing.

## 2. Health endpoint

`GET /api/health` runs `select 1` through Drizzle on every request (it awaits
`connection()` so it is never prerendered or cached under `cacheComponents`).
`200 {"ok":true,"db":true}` when the DB answers, `503 {"ok":false,"db":false}` otherwise.
`npm run build` lists it as dynamic (`ƒ /api/health`).

## 3. Create the app (staging)

Based on Hostinger's Node.js web app flow (deploy from GitHub or upload an archive):

- Source: GitHub repo, branch `launch-1` (or `main` once merged), or a zip upload.
  TODO (verify on Hostinger): which source option the chosen plan offers.
- Framework preset: Next.js, if offered. TODO (verify on Hostinger).
- Build command: `npm run build`
- Start command: `npm run start`
  TODO (verify on Hostinger): whether the panel asks for these or infers them, and
  whether a custom entry file is required.
- Node version: Next 16 needs Node >= 20.9; use the newest LTS offered.
  TODO (verify on Hostinger): exact version selectable and the port the app must bind.
- Memory: confirm `npm run build` completes within plan limits.
  TODO (verify on Hostinger): record peak memory / failure behaviour.

## 4. Environment variables

TODO (verify on Hostinger): where the env var screen lives and whether a redeploy is
needed after editing. Variables (see `.env.example`):

| Variable | Staging value |
|---|---|
| `DATABASE_URL` | Hostinger MySQL staging DB, `mysql://user:pass@host:3306/db` |
| `AUTH_SECRET`, `AUTH_URL` | generated secret; `https://staging.<domain>` |
| `SITE_URL` | `https://staging.<domain>` |
| `SITE_NOINDEX` | **`true`** on staging (must be unset/false only on production) |
| `ACTIVE_EDITION` | `2027` |
| `UPLOAD_DIR` | absolute path **outside** the deploy folder (see section 5) |
| `SMTP_*`, `MAIL_FROM`, `ORGANIZER_NOTIFY_EMAIL` | per `.env.example` |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | only for the first seed; remove afterwards |

Do not commit a `.env` file; the server uses real environment variables.

`SITE_NOINDEX` and `SITE_URL` are read by `npm run build` (`robots.txt` and `sitemap.xml`
are prerendered), so set them before building and rebuild after changing either one.
Check `https://<host>/robots.txt` after each deploy.

## 5. UPLOAD_DIR must be outside the deploy folder

Redeploys replace the app folder, so anything inside it is lost. Create a directory
such as `/home/<user>/cyberpulse-uploads-staging` (sibling of, not inside, the app
directory) and set `UPLOAD_DIR` to its absolute path.
TODO (verify on Hostinger): actual persistent path, permissions, and that the Node
process can write to it.

Verification: `touch $UPLOAD_DIR/survives.txt`, redeploy, confirm the file is still there.

## 6. Migrations and seed

The local scripts use `node --env-file=.env`, which **fails on a server with no
`.env` file**. Use the env-agnostic variants there; they read real environment variables:

| Where | Migrate | Seed |
|---|---|---|
| Local dev (reads `.env`) | `npm run db:migrate` | `npm run db:seed` |
| Local test DB | `DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate` | n/a |
| Server / CI (real env vars) | `npm run db:migrate:prod` | `npm run db:seed:prod` |

(`db:generate` is dev-only, run locally and commit the generated SQL.)

Notes:
- `db:migrate:prod` runs `drizzle-kit migrate`, and `db:seed:prod` runs `tsx src/db/seed.ts`.
  Both are devDependencies. TODO (verify on Hostinger): whether the build environment
  installs devDependencies and whether a shell/SSH or terminal is available to run these.
  If there is no shell, run migrations/seed from a local machine with
  `DATABASE_URL` pointed at the remote DB (check Hostinger Remote MySQL allows your IP),
  e.g. `DATABASE_URL="mysql://..." npm run db:migrate:prod`.
- The seed is idempotent.
- To migrate the local test DB: `DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate`
  (node's `--env-file` does not override variables already set).

## 7. Verify

```
curl -i https://staging.<domain>/api/health   # 200 {"ok":true,"db":true}
```

Then redeploy once and re-check the `UPLOAD_DIR` test file (section 5).
Record the final exact steps, Node version, and paths here.

## 8. Client IP behind Hostinger's proxy (rate limits)

TODO (verify on Hostinger): how the proxy sets `x-forwarded-for`. The sign-in limit
(10 per 15 minutes) and the contact form limit (5 per 10 minutes) key on its **first**
value, falling back to `x-real-ip`. If the proxy appends to a header sent by the client
instead of replacing it, anyone can pick their own "IP" and get past both limits.

Check: send requests with a made-up `X-Forwarded-For` (6 contact form submissions, a
different value each time, within 10 minutes). The 6th must still be refused. If it is
accepted, change `src/lib/client-ip.ts` to read the entry the proxy adds.

The limits are held in memory, so they assume a single Node process.

## 9. Findings (fill in during spike)

- Node version: TODO (verify on Hostinger)
- Build/start commands as entered: TODO (verify on Hostinger)
- Env var screen location: TODO (verify on Hostinger)
- UPLOAD_DIR path: TODO (verify on Hostinger)
- How migrations were run: TODO (verify on Hostinger)
- Uploads survived redeploy: TODO (verify on Hostinger)
- `next build` memory OK: TODO (verify on Hostinger)
- `x-forwarded-for` cannot be spoofed by the client: TODO (verify on Hostinger)
