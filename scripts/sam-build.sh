#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v sam >/dev/null || { echo "AWS SAM CLI not installed - see README."; exit 1; }
sam validate --template-file infrastructure/template.yaml
sam build --template-file infrastructure/template.yaml
echo "SAM build OK. Deploy with ./scripts/deploy.sh"
