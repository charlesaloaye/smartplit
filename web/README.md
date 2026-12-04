# SmartSplit Web (Laravel API + React SPA)

The Laravel 13 backend and integrated React 19 + Vite frontend for **SmartSplit** — video downloading, AI clip splitting, scene detection, reaction studio, multi-platform scheduling, and live streaming.

---

## Architecture & Tech Stack

- **Backend**: Laravel 13 (`^13.17`) on PHP 8.3+
- **Frontend**: React 19, React Router 7, Tailwind CSS v4, Vite 8 (`resources/js`)
- **Database**: SQLite (local default) or MySQL 8.0 / PostgreSQL 16
- **Cache & Queues**: Redis via Laravel Horizon (6 dedicated queues)
- **WebSockets / Live Updates**: Laravel Reverb (`JobProgressed` & live chat broadcasts)
- **Media Processing**: FFmpeg / `ffprobe` + `yt-dlp`
- **Authentication**: Laravel Sanctum (SPA cookies for web, bearer tokens for mobile) + Fortify 2FA
- **Storage**: Local disk in development; S3-compatible (Cloudflare R2 / AWS S3 / MinIO) with signed URLs in production

---

## Quickstart (Local Development)

### 1. Prerequisites

- PHP 8.3+ with extensions: `pdo_sqlite` / `pdo_mysql`, `redis`, `gd`, `bcmath`, `curl`, `mbstring`, `fileinfo`
- Composer 2.x
- Node.js 20+ & npm
- Redis running locally (e.g. `brew install redis && brew services start redis` on macOS, or via Docker)
- FFmpeg and `ffprobe`: `brew install ffmpeg` (macOS) or `apt install ffmpeg` (Ubuntu)
- `yt-dlp`: `brew install yt-dlp`

### 2. Install & Configure

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate:fresh --seed
npm install
```

*(Alternatively, run `composer run setup` for automated first-time setup.)*

### 3. Start Development Services

Start the API server, Horizon, Reverb, Pail logs, and Vite together:

```bash
php artisan dev
```

Or run each process in separate terminals:

```bash
php artisan serve
php artisan horizon
php artisan reverb:start
php artisan pail --timeout=0
npm run dev
```

Access Horizon at `http://localhost:8000/horizon`.

---

## Seeded Local Accounts (`UserSeeder`)

All local seed accounts share the password `Password123!`:

| Role | Email | Password | Plan |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `admin@smartsplit.test` | `Password123!` | — |
| **Support** | `support@smartsplit.test` | `Password123!` | — |
| **Moderator** | `moderator@smartsplit.test` | `Password123!` | — |
| **Pro Creator** | `pro@smartsplit.test` | `Password123!` | Premium |
| **Creator / Free** | `creator@example.com` | `Password123!` | Free |

---

## Horizon Queues

1. `downloads` — Video downloading from public social links via `yt-dlp`
2. `ffmpeg-split` — Fixed-interval video splitting, framing (`9:16` / `1:1`), and transcoding
3. `scene-analysis` — FFmpeg scene cut and silence detection
4. `ai-titles` — Title, caption, and hashtag generation using AI providers
5. `publish` — Social account posting and scheduled delivery
6. `live-recording` — Live stream recording, archiving, and post-live clip generation

---

## Testing & Code Quality

```bash
# Run Pest test suite
php artisan test

# Static analysis (Larastan)
./vendor/bin/phpstan analyse --memory-limit=1G

# Code style (Laravel Pint)
./vendor/bin/pint
```

---

## API Documentation

An OpenAPI 3.0 specification is available at [`openapi.yaml`](openapi.yaml).
