#!/bin/sh
set -e

echo "Running database migrations..."
alembic upgrade head

echo "Starting application server..."
exec gunicorn app.main:app \
  -w 4 \
  -k uvicorn.workers.UvicornWorker \
  -b 0.0.0.0:8000 \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
