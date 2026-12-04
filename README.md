# SmartSplit Fullstack

**SmartSplit** is a creator video platform for downloading public social videos, splitting long-form content into short clips (fixed intervals or smart scene/silence detection), generating AI-powered titles and hashtags, recording reaction videos, scheduling multi-platform publishing, and streaming live to multiple destinations with a unified chat.

Built by **Charles Aloaye**.

---

## Repository Structure

```text
smartsplit/
├── web/          # Laravel 13 API, Horizon queues, Reverb WebSockets & React 19 + Vite SPA
├── mobile/       # React Native (Expo) mobile app (not yet pushed)
└── docs/         # API & platform integration documentation
```

> Currently, this repository hosts the **`web/`** application (backend API + integrated React web frontend + admin console).

---

## Web Application (`web/`)

### Tech Stack

- **Backend**: Laravel 13 (`^13.17`), PHP 8.3+
- **Frontend**: React 19, React Router 7, Tailwind CSS v4, Vite 8
- **Authentication**: Laravel Sanctum (cookie sessions for web SPA, bearer tokens for mobile) + Fortify 2FA
- **Queues & Workers**: Redis + Laravel Horizon (6 dedicated queues)
- **Real-Time**: Laravel Reverb (WebSockets for job progress and live chat)
- **Media Processing**: FFmpeg / `ffprobe` + `yt-dlp`
- **AI & Transcription**: Laravel AI SDK + speech-to-text pipeline
- **Storage**: Local disk in development; S3-compatible (Cloudflare R2 / AWS S3 / MinIO) with signed URLs in production
- **Database**: SQLite (local default) or MySQL 8 / PostgreSQL 16
- **Quality & Testing**: Pest 4, Larastan (PHPStan), Laravel Pint

### Supported Platforms

Platform capabilities (`download`, `post`, `post_as_draft`, `schedule`, `go_live`, `live_chat`) are driven by `web/config/platforms.php`:

- TikTok, Instagram, YouTube, Facebook, X (Twitter), Snapchat, Pinterest, LinkedIn, Threads, Reddit, Vimeo

---

## Quickstart (`web/`)

### Prerequisites

- PHP 8.3+ (with `pdo_sqlite`/`pdo_mysql`, `redis`, `gd`, `bcmath`, `curl`, `mbstring`, `fileinfo`)
- Composer 2.x
- Node.js 20+ & npm
- Redis (e.g., `brew install redis && brew services start redis` on macOS)
- `ffmpeg` & `ffprobe` (`brew install ffmpeg`)
- `yt-dlp` (`brew install yt-dlp`)

### Setup

```bash
cd web
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm install
```

### Run Local Development

Start all services together (API server, Horizon, Reverb, Pail logs, and Vite):

```bash
cd web
php artisan dev
```

Or run them individually:

```bash
php artisan serve
php artisan horizon
php artisan reverb:start
php artisan pail --timeout=0
npm run dev
```

### Seeded Local Accounts (`UserSeeder`)

All seeded test accounts in local development use the password `Password123!`:

| Role | Email | Password | Plan |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `admin@smartsplit.test` | `Password123!` | — |
| **Support** | `support@smartsplit.test` | `Password123!` | — |
| **Moderator** | `moderator@smartsplit.test` | `Password123!` | — |
| **Pro Creator** | `pro@smartsplit.test` | `Password123!` | Premium |
| **Creator / Free** | `creator@example.com` | `Password123!` | Free |

---

## Horizon Queues

| Queue | Responsibility |
| :--- | :--- |
| `downloads` | Video inspection and downloading via `yt-dlp` |
| `ffmpeg-split` | Fixed-interval splitting, aspect-ratio framing (`9:16`, `1:1`), and transcoding |
| `scene-analysis` | Scene-cut detection and silence detection via FFmpeg |
| `ai-titles` | AI-generated viral titles, captions, and hashtags |
| `publish` | Multi-platform publishing and scheduled posts |
| `live-recording` | Live stream recording, archiving, and post-live clip generation |

---

## Testing & Code Quality

```bash
cd web

# Run Pest test suite
php artisan test

# Static analysis (Larastan)
./vendor/bin/phpstan analyse --memory-limit=1G

# Code style (Laravel Pint)
./vendor/bin/pint
```

---

## API Documentation

- OpenAPI 3.0 specification: [`web/openapi.yaml`](web/openapi.yaml)
- Additional setup details: [`web/README.md`](web/README.md)
