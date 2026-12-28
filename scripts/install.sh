#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "Installing frontend dependencies..."
(cd frontend && npm install)
echo "Installing backend dependencies..."
(cd backend && npm install)
echo "Done. Run ./scripts/run-local.sh for mock mode."
