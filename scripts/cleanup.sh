#!/usr/bin/env bash
# Delete ALL AWS resources for this POC (stack, tables, bucket contents, users).
set -euo pipefail
cd "$(dirname "$0")/.."
STACK="${STACK_NAME:-servicedesk-poc}"
REGION="${AWS_REGION:-ap-south-1}"
read -r -p "Delete stack '$STACK' in $REGION and ALL its data? Type DELETE to confirm: " CONFIRM
[ "$CONFIRM" = "DELETE" ] || { echo "Cancelled."; exit 0; }
BUCKET="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='AttachmentsBucketName'].OutputValue" --output text 2>/dev/null || true)"
if [ -n "${BUCKET:-}" ] && [ "$BUCKET" != "None" ]; then
  echo "Emptying attachment bucket $BUCKET ..."
  aws s3 rm "s3://$BUCKET" --recursive --region "$REGION" || true
fi
sam delete --stack-name "$STACK" --region "$REGION" --no-prompts
echo "Cleanup complete. Verify in the AWS console that no resources remain."
