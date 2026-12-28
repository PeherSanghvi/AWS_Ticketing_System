#!/usr/bin/env bash
# Reads CloudFormation stack outputs and writes frontend/.env for AWS mode.
set -euo pipefail
cd "$(dirname "$0")/.."
STACK="${STACK_NAME:-servicedesk-poc}"
REGION="${AWS_REGION:-ap-south-1}"
command -v aws >/dev/null || { echo "AWS CLI not installed - see README."; exit 1; }
aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION"   --query 'Stacks[0].Outputs' --output json > /tmp/servicedesk-outputs.json
python3 - "$REGION" <<'PY'
import json, sys
outputs = {o['OutputKey']: o['OutputValue'] for o in json.load(open('/tmp/servicedesk-outputs.json'))}
region = sys.argv[1]
env = f"""VITE_APP_MODE=aws
VITE_AWS_REGION={region}
VITE_API_BASE_URL={outputs['ApiUrl']}
VITE_COGNITO_USER_POOL_ID={outputs['UserPoolId']}
VITE_COGNITO_CLIENT_ID={outputs['AppClientId']}
VITE_COGNITO_DOMAIN={outputs['CognitoDomain']}
VITE_LOGIN_CALLBACK_URL=http://localhost:5173/auth/callback
VITE_LOGOUT_CALLBACK_URL=http://localhost:5173/login
VITE_GOOGLE_FEDERATION=false
"""
open('frontend/.env', 'w').write(env)
print('frontend/.env written for AWS mode (git-ignored, never commit it).')
PY
