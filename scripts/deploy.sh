#!/usr/bin/env bash
# Deploy to YOUR AWS account. Review README cost notes first.
# Usage: COGNITO_DOMAIN_PREFIX=servicedesk-yourname-2026 ./scripts/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
STACK="${STACK_NAME:-servicedesk-poc}"
REGION="${AWS_REGION:-ap-south-1}"
DOMAIN="${COGNITO_DOMAIN_PREFIX:?Set COGNITO_DOMAIN_PREFIX to a globally unique prefix, e.g. servicedesk-yourname-2026}"
command -v aws >/dev/null || { echo "AWS CLI not installed - see README."; exit 1; }
command -v sam >/dev/null || { echo "AWS SAM CLI not installed - see README."; exit 1; }
aws sts get-caller-identity >/dev/null || { echo "AWS credentials not configured. Run: aws configure (or aws sso login)"; exit 1; }
./scripts/sam-build.sh
sam deploy --stack-name "$STACK" --region "$REGION" --resolve-s3 \
  --capabilities CAPABILITY_IAM --confirm-changeset \
  --parameter-overrides "CognitoDomainPrefix=$DOMAIN" "LambdaRuntime=${LAMBDA_RUNTIME:-nodejs20.x}"
./scripts/configure-frontend-env.sh
echo "Deployed. Start the frontend in AWS mode: cd frontend && npm run dev"
echo "Then register a user, and grant Agent access with ./scripts/create-agent.sh <email>"
