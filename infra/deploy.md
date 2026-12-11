# Deploying Volta to Google Cloud Run + Neon

One container serves the storefront, the admin panel (`/admin/`) and the API. Nothing here has been run yet:
it needs your project details. Everything is a one-time setup except step 6, which is every release.

## What you need to provide
- GCP project id (and billing enabled) and region (default `asia-south1`, Mumbai)
- Neon: the **pooled** connection string (host contains `-pooler`) and the **direct** one
- A bucket name for uploaded photos (globally unique, e.g. `volta-media-<project>`)
- The public address, e.g. `https://www.example.com`
- The owner's email address and a strong first password

## 1. Enable services and create the registry
```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
gcloud artifacts repositories create volta --repository-format=docker --location=asia-south1
gcloud iam service-accounts create volta-run --display-name="Volta Cloud Run"
```

## 2. Photo bucket
Photos are public (they appear on the storefront), so the bucket is publicly readable; only the service can write.
```bash
gcloud storage buckets create gs://<BUCKET> --location=asia-south1 --uniform-bucket-level-access
gcloud storage buckets add-iam-policy-binding gs://<BUCKET> --member=allUsers --role=roles/storage.objectViewer
gcloud storage buckets add-iam-policy-binding gs://<BUCKET> \
  --member=serviceAccount:volta-run@<PROJECT_ID>.iam.gserviceaccount.com --role=roles/storage.objectAdmin
```

## 3. Secrets
```bash
printf '%s' '<NEON_POOLED_URL>' | gcloud secrets create volta-db-pooled-url --data-file=-
printf '%s' '<NEON_DIRECT_URL>' | gcloud secrets create volta-db-direct-url --data-file=-
openssl rand -base64 48 | tr -d '\n' | gcloud secrets create volta-session-secret --data-file=-
for s in volta-db-pooled-url volta-db-direct-url volta-session-secret; do
  gcloud secrets add-iam-policy-binding $s \
    --member=serviceAccount:volta-run@<PROJECT_ID>.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
done
```

## 4. Let Cloud Build deploy
```bash
PROJECT_NUMBER=$(gcloud projects describe <PROJECT_ID> --format='value(projectNumber)')
for role in run.admin iam.serviceAccountUser artifactregistry.writer; do
  gcloud projects add-iam-policy-binding <PROJECT_ID> --member=serviceAccount:$PROJECT_NUMBER@cloudbuild.gserviceaccount.com --role=roles/$role
done
```

## 5. First release
```bash
gcloud builds submit --config=infra/cloudbuild.yaml \
  --substitutions=_BUCKET=<BUCKET>,_SITE_URL=https://<YOUR_DOMAIN>,_REGION=asia-south1 .
```
This runs the tests, builds the image, applies the database migrations (job `volta-migrate`) and deploys the service `volta`.

## 6. First owner and starter content (once)
Creates the owner account and the starter catalogue and pages (the same content you see locally). Safe to re-run.
```bash
printf '%s' '<FIRST_PASSWORD>' | gcloud secrets create volta-seed-password --data-file=-
gcloud secrets add-iam-policy-binding volta-seed-password \
  --member=serviceAccount:volta-run@<PROJECT_ID>.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
gcloud run jobs deploy volta-seed --region=asia-south1 \
  --image=asia-south1-docker.pkg.dev/<PROJECT_ID>/volta/app:<COMMIT_SHA> \
  --service-account=volta-run@<PROJECT_ID>.iam.gserviceaccount.com \
  --command=node --args=apps/api/dist/seed.js \
  --set-env-vars=NODE_ENV=production,STORAGE_DRIVER=gcs,GCS_BUCKET=<BUCKET>,PUBLIC_MEDIA_BASE_URL=https://storage.googleapis.com/<BUCKET>,SEED_ADMIN_EMAIL=<OWNER_EMAIL> \
  --set-secrets=DATABASE_URL=volta-db-direct-url:latest,SEED_ADMIN_PASSWORD=volta-seed-password:latest \
  --execute-now --wait
```
Change the password from **Account** after signing in, then delete the secret and the job.

## 7. Domain
```bash
gcloud beta run domain-mappings create --service=volta --domain=<YOUR_DOMAIN> --region=asia-south1
```
Add the DNS records it prints, and keep `SITE_URL` equal to the final address (it drives sitemaps and canonical links).

## Every later release
Push to the branch or re-run step 5. Migrations are applied automatically before the new version goes live.

## Before launch
- Open the admin: confirm "Free shipping", "30-day returns" and hallmark wording under **Site & Globals** (they were carried over from the old storefront).
- Fill in the WhatsApp number under **Site & Globals → Settings**; the "Enquire on WhatsApp" buttons stay hidden until it is set.
- Publish the About and Contact pages when their text is ready (they are drafts).
