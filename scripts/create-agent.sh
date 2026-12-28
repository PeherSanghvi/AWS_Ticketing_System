#!/usr/bin/env bash
# Grant Agent access (admin only). The user must already be registered.
# Usage: ./scripts/create-agent.sh agent@example.com
set -euo pipefail
EMAIL="${1:?Usage: ./scripts/create-agent.sh <registered-user-email>}"
STACK="${STACK_NAME:-servicedesk-poc}"
REGION="${AWS_REGION:-ap-south-1}"
POOL_ID="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text)"
aws cognito-idp admin-add-user-to-group --user-pool-id "$POOL_ID" \
  --username "$EMAIL" --group-name Agent --region "$REGION"
echo "$EMAIL is now in the Agent group. They must log out and back in to get the new role."
