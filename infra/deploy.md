# Deploying Volta to Google Cloud Run + Neon

One container serves the storefront (`/`), the admin panel (`/admin/`) and the API (`/api`). Project: `volta-517412`,
region `us-east4` (next to the Neon database in Ohio, and a region where custom-domain mapping is available).

## What exists in the cloud
| Thing | Name |
| --- | --- |
| Cloud Run service | `volta` |
| Cloud Run jobs (run once, then exit) | `volta-migrate`, `volta-seed` |
| Container registry | Artifact Registry repo `volta` |
| Photos | bucket `volta-517412-media` (public read; only the service can write) |
| Secrets (Secret Manager) | `volta-db-pooled-url`, `volta-db-direct-url`, `volta-session-secret`, `volta-smtp-pass` |
| Service identity | `volta-run@volta-517412.iam.gserviceaccount.com` |

The database is Neon (outside Google Cloud). The app uses the **pooled** connection; migrations use the **direct** one.

## One-time setup (already done)
```bash
P=volta-517412; R=us-east4
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com --project $P
gcloud artifacts repositories create volta --repository-format=docker --location=$R --project $P
gcloud iam service-accounts create volta-run --project $P
gcloud storage buckets create gs://$P-media --location=$R --uniform-bucket-level-access --project $P
# Photos: anyone can fetch a photo whose address they know, nobody can list the bucket, and only the app (which only
# signed-in admins can drive) can add or delete. legacyObjectReader reads objects; objectViewer would also allow listing.
gcloud storage buckets add-iam-policy-binding gs://$P-media --member=allUsers --role=roles/storage.legacyObjectReader --project $P
gcloud storage buckets add-iam-policy-binding gs://$P-media --member=serviceAccount:volta-run@$P.iam.gserviceaccount.com --role=roles/storage.objectUser --project $P
# secrets: printf '%s' '<value>' | gcloud secrets create <name> --data-file=- ; then grant roles/secretmanager.secretAccessor to volta-run
```

## Every release
Merge to `main` on GitHub. `.github/workflows/ci-cd.yml` then typechecks, tests and builds; if that passes it builds the
image (tagged with the commit), runs the migration job and deploys. Pull requests run the same checks but never deploy.
Watch it under the repository's **Actions** tab. To roll back, revert the commit on `main`.

GitHub holds no password or key. It signs in as `volta-deploy@volta-517412.iam.gserviceaccount.com` through Workload
Identity Federation (pool `github`), and Google only accepts that from the `main` branch of `Pree-1475/Volta`.
The deploy account may deploy Cloud Run, push to the `volta` image repository and run as `volta-run`; nothing else.

`SITE_URL` (in the workflow) must be the public address people use (it drives sitemaps and canonical links). Change it
there when a custom domain is mapped.

In an emergency you can still release by hand from a machine that is signed in to gcloud:
`PROJECT=volta-517412 BUCKET=volta-517412-media SITE_URL=https://<your-address> TAG=<image tag> infra/release.sh`
(the image must already be in the registry).

## First owner and starter content (once)
Already done for the first owner. To create the owner and starter content on a new database, run this once (safe to re-run), then delete the job and the secret. Pick a strong first password; change it
under **Account** after signing in.
```bash
printf '%s' '<FIRST_PASSWORD>' | gcloud secrets create volta-seed-password --data-file=- --project volta-517412
gcloud secrets add-iam-policy-binding volta-seed-password --project volta-517412 \
  --member=serviceAccount:volta-run@volta-517412.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
gcloud run jobs deploy volta-seed --project volta-517412 --region us-east4 \
  --image us-east4-docker.pkg.dev/volta-517412/volta/app:latest \
  --service-account volta-run@volta-517412.iam.gserviceaccount.com \
  --command node --args apps/api/dist/seed.js \
  --set-env-vars NODE_ENV=production,STORAGE_DRIVER=gcs,GCS_BUCKET=volta-517412-media,PUBLIC_MEDIA_BASE_URL=https://storage.googleapis.com/volta-517412-media,SEED_ADMIN_USERNAME=<OWNER_ID> \
  --set-secrets DATABASE_URL=volta-db-direct-url:latest,SESSION_SECRET=volta-session-secret:latest,SEED_ADMIN_PASSWORD=volta-seed-password:latest \
  --max-retries 0 --execute-now --wait
```

## Loading the supplier catalogue (once)
The source document and its images are large and are not in git. From a machine that has them (and `DATABASE_URL` pointing at the
database, plus the `GCS_BUCKET`/`STORAGE_DRIVER=gcs` settings and Google credentials for the photo bucket):
```bash
python3 scripts/extract-kushals.py       # writes apps/api/seed-assets/kushals/ (stops if a product has no price)
npm run db:import-kushals -w apps/api    # adds what is missing; safe to run again
```
Nothing is starred as featured; choose those in the admin (**Products**, tick rows, **Feature**).

## Your own domain
Cloud Run's built-in domain mapping works in `us-east4` but is a **Preview** feature (Google: not recommended for
production because of latency). It is free and fine to start with:
```bash
gcloud beta run domain-mappings create --service volta --domain <your-domain> --region us-east4 --project volta-517412
```
Add the DNS records it prints at your domain registrar. Certificates take 15 minutes to a few hours. The production-grade
alternative is a Google load balancer in front of the service (about $18/month). Nothing in the app changes between them.

## Before launch
- Open **Site & Globals → Business info** and replace the placeholder phone, WhatsApp number and email.
- Confirm the "free shipping" and "30-day returns" wording is right for your business.
- Publish the About and Contact pages when their text is ready (they are drafts).
- The first visitor after a quiet spell waits a few seconds (the service and the free-tier database both sleep when idle).
  Set `MIN_INSTANCES=1` on `infra/release.sh` (about $7/month) to keep the service warm.

## Replacing the supplier thumbnails with full-size photos (once)
The Word document only had one 300px thumbnail per product. This reads the supplier's public listing and loads every photo.
It needs your own gcloud login (it copies files to the bucket with `gcloud storage cp`) and the database URL; nothing is stored in git.
```bash
cd apps/api
export DATABASE_URL="$(gcloud secrets versions access latest --secret volta-db-direct-url --project volta-517412)"
export STORAGE_DRIVER=local LOCAL_MEDIA_DIR=/tmp/volta-photos GCS_BUCKET=volta-517412-media GCP_PROJECT=volta-517412
PHOTO_LIMIT=40 npm run db:sync-kushals-photos     # trial run on 40 products
npm run db:sync-kushals-photos                    # everything (safe to stop and re-run; it skips finished products)
npm run db:sync-kushals-photos -- cleanup         # afterwards: delete the replaced thumbnails nothing uses
```

## Keeping the container registry small
Every deploy pushes a new image (about 150 MB) to Artifact Registry, and old ones are never needed again. The repository has a cleanup policy that keeps the 9 most recent versions (each deploy adds 3: the image, its manifest list and its attestation, so that is the last 3 deploys) and deletes the rest. Google applies it about once a day. Keep it above 3 so a failed deploy can never leave the live revision without its image. To see or change it:

```bash
gcloud artifacts repositories describe volta --location us-east4 --project volta-517412 --format="yaml(cleanupPolicies)"
gcloud artifacts repositories set-cleanup-policies volta --location us-east4 --project volta-517412 --policy=policy.json --no-dry-run
```

