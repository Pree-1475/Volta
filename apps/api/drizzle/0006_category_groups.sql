CREATE TABLE "category_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_groups_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "group_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_group_id_category_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."category_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- File the existing categories on shelves by the kind of jewellery in their name. A category that matches nothing
-- stays unfiled and shows under "More". Shelves are only created when something belongs on them, and each shelf
-- lists its categories by how many pieces are on sale, most first.
INSERT INTO "category_groups" ("name", "slug", "sort_order")
SELECT s.name, s.slug, s.pos
FROM (VALUES
  ('Necklaces', 'necklaces', 0, 'necklace'),
  ('Earrings', 'earrings', 1, 'earring'),
  ('Bangles & Bracelets', 'bangles-bracelets', 2, 'bangle|bracelet|kada|cuff|hathpan'),
  ('Rings', 'rings', 3, 'finger ring|toe ring'),
  ('Chains & Pendants', 'chains-pendants', 4, 'chain|pendant'),
  ('Mangalsutra', 'mangalsutra', 5, 'mangalsutra'),
  ('Hair & Head', 'hair-head', 6, 'tikka|matil|nath|choti|hair brooch'),
  ('Belts, Armlets & Anklets', 'belts-armlets-anklets', 7, 'belt|bajuband|payal')
) AS s(name, slug, pos, pattern)
WHERE EXISTS (SELECT 1 FROM "categories" c WHERE c."name" ~* s.pattern);
--> statement-breakpoint
UPDATE "categories" c SET "group_id" = g."id", "group_order" = o."rank"
FROM (
  SELECT m."id", m."slug", row_number() OVER (PARTITION BY m."slug" ORDER BY m."pieces" DESC, m."name") - 1 AS "rank"
  FROM (
    SELECT c2."id", c2."name",
      -- First match wins, so "Silver Chain Pendant Earring Set" is a pendant, not an earring.
      (SELECT r.slug FROM (VALUES
        (1, 'chains-pendants', 'chain|pendant'),
        (2, 'mangalsutra', 'mangalsutra'),
        (3, 'necklaces', 'necklace'),
        (4, 'earrings', 'earring'),
        (5, 'bangles-bracelets', 'bangle|bracelet|kada|cuff|hathpan'),
        (6, 'rings', 'finger ring|toe ring'),
        (7, 'hair-head', 'tikka|matil|nath|choti|hair brooch'),
        (8, 'belts-armlets-anklets', 'belt|bajuband|payal')
      ) AS r(prio, slug, pattern) WHERE c2."name" ~* r.pattern ORDER BY r.prio LIMIT 1) AS "slug",
      (SELECT count(*) FROM "products" p WHERE p."category_id" = c2."id" AND p."status" = 'active') AS "pieces"
    FROM "categories" c2
  ) m
  WHERE m."slug" IS NOT NULL
) o
JOIN "category_groups" g ON g."slug" = o."slug"
WHERE c."id" = o."id";
