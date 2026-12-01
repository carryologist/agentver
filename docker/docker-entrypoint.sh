#!/usr/bin/env bash
# =============================================================================
# Agentver — Docker Entrypoint
# =============================================================================
# Runs database migrations then starts the Next.js server.
# =============================================================================
set -e

echo "Running database migrations..."
# Prisma 7 resolves the datasource url from packages/database/prisma.config.ts,
# so migrations must be run from that directory (the config is not auto-discovered
# from the repo root).
cd /app/packages/database && npx prisma migrate deploy

echo "Starting Agentver..."
# Return to the repo root — the server must run from /app, not the database package.
cd /app && exec node apps/dashboard/server.js
