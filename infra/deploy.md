# Volta CMS Deployment Runbook (GCP Cloud Run + Neon + GCS)

> **Note:** Real deployment is intentionally left for the owner/Claude once credentials are supplied.

## 1. Prerequisites
- GCP Project ID & Region (`asia-south1`)
- Neon Postgres connection strings (pooled `-pooler` for `DATABASE_URL`, direct for migrations)
- GCS bucket name for media uploads
- Custom domain & first owner email

## 2. Artifact Registry & Service Account
```bash
gcloud artifacts repositories create volta --repository-format=docker --location=asia-south1
gcloud iam service-accounts create volta-run --display-name="Volta Cloud Run"
```

## 3. Cloud Storage Bucket + CORS
```bash
gcloud storage buckets create gs://<BUCKET_NAME> --location=asia-south1
gcloud storage buckets add-iam-policy-binding gs://<BUCKET_NAME> \
  --member="serviceAccount:volta-run@<PROJECT_ID>.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"
```

## 4. Secret Manager
```bash
printf '%s' '<POOLED_NEON_URL>' | gcloud secrets create volta-db-url --data-file=-
printf '%s' '<32_CHAR_RANDOM_SECRET>' | gcloud secrets create volta-session-secret --data-file=-
```

## 5. Deploy to Cloud Run
```bash
gcloud builds submit --config=infra/cloudbuild.yaml .
gcloud run deploy volta-cms \
  --image=asia-south1-docker.pkg.dev/<PROJECT_ID>/volta/api:latest \
  --region=asia-south1 \
  --service-account=volta-run@<PROJECT_ID>.iam.gserviceaccount.com \
  --min-instances=1 \
  --concurrency=80 \
  --set-env-vars="NODE_ENV=production,STORAGE_DRIVER=gcs,GCS_BUCKET=<BUCKET_NAME>" \
  --set-secrets="DATABASE_URL=volta-db-url:latest,SESSION_SECRET=volta-session-secret:latest" \
  --allow-unauthenticated
```
