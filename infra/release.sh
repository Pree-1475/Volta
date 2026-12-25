#!/usr/bin/env bash
# Releases a built image (default tag: latest): applies database migrations, then deploys the service.
# Run it as the person releasing (it uses your gcloud login):
#   PROJECT=volta-517412 BUCKET=volta-517412-media SITE_URL=https://example.com infra/release.sh
set -euo pipefail

: "${PROJECT:?set PROJECT}" "${BUCKET:?set BUCKET}" "${SITE_URL:?set SITE_URL}"
REGION="${REGION:-us-east4}"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT}/volta/app:${TAG:-latest}"
SA="volta-run@${PROJECT}.iam.gserviceaccount.com"

echo "Migrating the database..."
gcloud run jobs deploy volta-migrate --project "$PROJECT" --region "$REGION" --image "$IMAGE" \
  --service-account "$SA" --command node --args apps/api/dist/migrate.js --set-env-vars NODE_ENV=production \
  --set-secrets DATABASE_URL=volta-db-direct-url:latest,SESSION_SECRET=volta-session-secret:latest --max-retries 0 --execute-now --wait

echo "Deploying the service..."
gcloud run deploy volta --project "$PROJECT" --region "$REGION" --image "$IMAGE" \
  --service-account "$SA" --allow-unauthenticated \
  --min-instances "${MIN_INSTANCES:-0}" --max-instances 3 --memory 1Gi --concurrency 80 \
  --set-env-vars "STORAGE_DRIVER=gcs,GCS_BUCKET=${BUCKET},PUBLIC_MEDIA_BASE_URL=https://storage.googleapis.com/${BUCKET},SITE_URL=${SITE_URL},DB_POOL_MAX=5,SMTP_HOST=${SMTP_HOST:-smtp.gmail.com},SMTP_PORT=${SMTP_PORT:-587},SMTP_USER=${SMTP_USER:-doreply.volta@gmail.com},EMAIL_FROM=${EMAIL_FROM:-doreply.volta@gmail.com}" \
  --set-secrets "DATABASE_URL=volta-db-pooled-url:latest,SESSION_SECRET=volta-session-secret:latest,SMTP_PASS=volta-smtp-pass:latest"
