#!/bin/sh
# Prepares the app, then runs the container's command (web, horizon, scheduler or reverb).
set -e

cd /app

if [ -z "$APP_KEY" ]; then
    echo "APP_KEY is not set. Generate one with: php artisan key:generate --show" >&2
    exit 1
fi

php artisan storage:link --force >/dev/null 2>&1 || true
php artisan optimize

# Only one container should run migrations. Set RUN_MIGRATIONS=true on the web service.
if [ "$RUN_MIGRATIONS" = "true" ]; then
    php artisan migrate --force
fi

exec "$@"
