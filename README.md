# QCU Library Management System

A student-facing library portal for Quezon City University. Students can search the catalog, borrow, renew and return books, and reserve study rooms.

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS (`src/`)
- **Backend:** plain PHP 8.1+ JSON API with PDO (`api/`)
- **Database:** MySQL / MariaDB (`database/`)

## Features

| Area | What it does |
|---|---|
| Accounts | Register with student ID (`23-0001` format), log in, change password. Accounts lock for 15 minutes after 5 failed logins. Sessions expire after 30 minutes idle. |
| Forgot password | `/forgot-password` logs a reset request and shows a reference number (e.g. `RST-7K3Q9A`). Staff check the student's school ID at the circulation desk and set a new password. The page gives the same answer whether or not the account exists, so it can't be used to discover student IDs. |
| Staff console (`/admin`) | Librarian sign in at `/admin/login`. **Overview:** live KPIs, desk check-in search, loans per day, shelf availability by category, today's rooms, activity feed. **Circulation:** on loan, overdue and returned loans with check-in. **Catalog:** add, edit and delete books and set copy counts (copies on loan and books with loan history are protected). **Room bookings:** upcoming and past, with cancel. **Students:** search, loan counts, unlock locked accounts. **Reset requests:** match the reference, then issue a one-time temporary password. Every `api/admin/*` endpoint re-checks the staff role on the server. |
| Landing page | Live open/closed status from library hours, live catalog figures (`api/stats.php`), features, how it works, library rules, FAQ. |
| Catalog | Debounced search by title/author/ISBN, category filter, "available only" toggle, sort by title/author/popularity/newest, live copy counts, book details modal. |
| Loans | Borrow in one click (14-day loans, max 3 at a time, blocked while anything is overdue). Renew once, return with confirmation, due-date badges. |
| History | Full borrowing history with All / On loan / Overdue / Returned tabs and late-return flags. |
| Study rooms | Day view with a booking timeline per room. Reservations run 30 min–3 h, Mon–Fri 8 AM–6 PM, with no overlaps and at most 3 upcoming per student. Cancel upcoming bookings. |
| Profile | Edit name, course, year level and PH mobile number, with validation on both client and server. |

## Run it locally (Windows + XAMPP)

Requires Node 18+, plus XAMPP (or any PHP 8.1+ with `pdo_mysql`, and MySQL/MariaDB).

```bash
# 1. Start MySQL (XAMPP Control Panel → MySQL → Start)

# 2. Create the database and demo data (safe to re-run; never drops anything)
C:\xampp\mysql\bin\mysql.exe -uroot -e "source database/schema.sql"
C:\xampp\mysql\bin\mysql.exe -uroot -e "source database/seed.sql"

# 3. Install frontend dependencies
npm install

# 4. Start the API (terminal 1). Use plain `php` if PHP is on your PATH (that is what `npm run api` does).
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t api

# 5. Start the web app (terminal 2)
npm run dev
```

If you set up the database before the forgot password or staff features existed, re-run step 2. It adds the `password_reset_requests` table, the `role` column and the librarian account, and changes nothing else.

Open http://localhost:5173 and log in with the demo account:

- **Student ID:** `23-0001`
- **Password:** `Library@2026`

Library staff sign in at http://localhost:5173/admin/login with the librarian account listed at the top of `database/seed.sql`. Change that password before any real use.

Vite proxies `/api/*` to `http://127.0.0.1:8000`, so the browser sees a single origin and the PHP session cookie works without CORS.

### Database settings

Copy `.env.example` to `.env` in the project root (`copy .env.example .env`). `api/config.php` loads it through `api/env.php` and needs `DB_HOST`, `DB_NAME`, `DB_USER` and `DB_PASS` to be present. Empty values fall back to `127.0.0.1`, `qcu_library`, `root` and an empty password, which match a stock XAMPP install. Real server environment variables override `.env`. `.env` is git-ignored and `.htaccess` blocks web access to it. Never commit it.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server on :5173 |
| `npm run api` | PHP built-in server on :8000 (needs `php` on PATH) |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run db:setup` | Create/seed the database (needs `mysql` on PATH) |
| `npm run typecheck` / `npm run lint` | Static checks |
| `bash scripts/admin-smoke-test.sh` | Staff API test (41 checks): every admin endpoint refuses anonymous (401) and student (403) callers, then each staff flow. Same `BASE` option. |
| `bash scripts/smoke-test.sh` | End-to-end API test (43 checks). Set `BASE=http://localhost:5173/api` to go through the proxy. It creates a throwaway `99-xxxx` user with an `@test.local` email. |

## Project layout

```
api/            PHP endpoints; config.php holds shared bootstrap, validation helpers and business limits
database/       schema.sql, seed.sql (MySQL); oracle_users_legacy.sql is the original Oracle draft, kept for reference
scripts/        smoke-test.sh
src/
  components/   ui.tsx (Button, TextField, Modal, Badge, BookCover…), layouts, auth shell
  context/      AuthContext (session state, expiry handling)
  lib/          api.ts (typed client), format.ts (dates, due labels), useLoad.ts (fetch hook)
  pages/        one file per route
```

## Production notes

- Serve `dist/` and `api/` from the same origin (e.g. Apache with `api/` under the site root), or the session cookie will not be sent.
- Password resets are completed in person, because no email service is configured. Staff handle requests in the console under Reset requests.
- The QCU seal (`public/qcu-logo.png`) is the university's official logo. It is used here for the university's own library system.
