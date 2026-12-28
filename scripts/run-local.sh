#!/usr/bin/env bash
# Local development in MOCK mode (no AWS account or credentials needed).
set -euo pipefail
cd "$(dirname "$0")/../frontend"
[ -d node_modules ] || npm install
echo "Starting ServiceDesk in DEMO/MOCK mode at http://localhost:5173"
echo "Demo logins: customer@demo.local / agent@demo.local (any password)"
VITE_APP_MODE=mock npm run dev
