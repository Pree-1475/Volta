-- Rebrand stored CMS globals, pages, page versions, collections, products, media alt text, redirects and owner names from Volta to Vesenti.
-- Infrastructure identifiers (e.g. volta-517412) are left untouched if ever present.

UPDATE "globals"
SET "published" = regexp_replace(
      regexp_replace(
        regexp_replace("published"::text, '\mVOLTA\M', 'VESENTI', 'g'),
        '\mVolta\M', 'Vesenti', 'g'
      ),
      '\mvolta\M(?!-517412)', 'vesenti', 'g'
    )::jsonb,
    "draft" = CASE
      WHEN "draft" IS NULL THEN NULL
      ELSE regexp_replace(
        regexp_replace(
          regexp_replace("draft"::text, '\mVOLTA\M', 'VESENTI', 'g'),
          '\mVolta\M', 'Vesenti', 'g'
        ),
        '\mvolta\M(?!-517412)', 'vesenti', 'g'
      )::jsonb
    END
WHERE "published"::text ~* 'volta' OR "draft"::text ~* 'volta';
--> statement-breakpoint
UPDATE "pages"
SET "title" = regexp_replace(regexp_replace(regexp_replace("title", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g'),
    "seo" = regexp_replace(regexp_replace(regexp_replace("seo"::text, '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g')::jsonb,
    "draft_blocks" = regexp_replace(regexp_replace(regexp_replace("draft_blocks"::text, '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g')::jsonb
WHERE "title" ~* 'volta' OR "seo"::text ~* 'volta' OR "draft_blocks"::text ~* 'volta';
--> statement-breakpoint
UPDATE "page_versions"
SET "title" = regexp_replace(regexp_replace(regexp_replace("title", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g'),
    "seo" = regexp_replace(regexp_replace(regexp_replace("seo"::text, '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g')::jsonb,
    "blocks" = regexp_replace(regexp_replace(regexp_replace("blocks"::text, '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'), '\mvolta\M(?!-517412)', 'vesenti', 'g')::jsonb
WHERE "title" ~* 'volta' OR "seo"::text ~* 'volta' OR "blocks"::text ~* 'volta';
--> statement-breakpoint
UPDATE "collections"
SET "slug" = CASE
      WHEN "slug" = 'volta-s-collection' AND NOT EXISTS (SELECT 1 FROM "collections" c2 WHERE c2."slug" = 'vesenti-s-collection')
      THEN 'vesenti-s-collection'
      ELSE "slug"
    END,
    "title" = regexp_replace(regexp_replace("title", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "description" = regexp_replace(regexp_replace("description", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "seo_title" = regexp_replace(regexp_replace("seo_title", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "seo_description" = regexp_replace(regexp_replace("seo_description", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g')
WHERE "slug" ~* 'volta' OR "title" ~* 'volta' OR "description" ~* 'volta' OR "seo_title" ~* 'volta' OR "seo_description" ~* 'volta';
--> statement-breakpoint
UPDATE "products"
SET "slug" = CASE
      WHEN "slug" = 'volta-twist-ring' AND NOT EXISTS (SELECT 1 FROM "products" p2 WHERE p2."slug" = 'vesenti-twist-ring')
      THEN 'vesenti-twist-ring'
      ELSE "slug"
    END,
    "name" = regexp_replace(regexp_replace("name", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "description" = regexp_replace(regexp_replace("description", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "seo_title" = regexp_replace(regexp_replace("seo_title", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g'),
    "seo_description" = regexp_replace(regexp_replace("seo_description", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g')
WHERE "slug" ~* 'volta' OR "name" ~* 'volta' OR "description" ~* 'volta' OR "seo_title" ~* 'volta' OR "seo_description" ~* 'volta';
--> statement-breakpoint
UPDATE "media"
SET "alt_default" = regexp_replace(regexp_replace("alt_default", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g')
WHERE "alt_default" ~* 'volta';
--> statement-breakpoint
UPDATE "product_media"
SET "alt" = regexp_replace(regexp_replace("alt", '\mVOLTA\M', 'VESENTI', 'g'), '\mVolta\M', 'Vesenti', 'g')
WHERE "alt" ~* 'volta';
--> statement-breakpoint
UPDATE "users"
SET "name" = regexp_replace("name", '\mVolta\M', 'Vesenti', 'g')
WHERE "name" ~* 'volta';
--> statement-breakpoint
UPDATE "redirects"
SET "to_path" = replace("to_path", '/collections/volta-s-collection', '/collections/vesenti-s-collection')
WHERE "to_path" LIKE '%/collections/volta-s-collection%';
--> statement-breakpoint
INSERT INTO "redirects" ("from_path", "to_path", "status_code")
SELECT '/collections/volta-s-collection', '/collections/vesenti-s-collection', 301
WHERE EXISTS (SELECT 1 FROM "collections" WHERE "slug" = 'vesenti-s-collection')
ON CONFLICT ("from_path") DO NOTHING;
