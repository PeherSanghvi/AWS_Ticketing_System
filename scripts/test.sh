#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== Backend unit tests =="
(cd backend && npm test)
echo "== Frontend unit tests =="
(cd frontend && npm test)
echo "== Frontend production build =="
(cd frontend && npm run build)
echo "All tests and build passed."
