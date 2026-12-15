-- 1. "Secure Payments" promises a checkout the shop does not have (orders go through WhatsApp), so it is removed.
--    The hallmark promise is true for silver pieces only, so it now shows only on those.
--    (Both can be changed in the admin under Site & globals -> Trust items.)
UPDATE "globals"
SET "published" = jsonb_set("published", '{items}', COALESCE((
      SELECT jsonb_agg(CASE WHEN i ->> 'icon' = 'hallmark' THEN i || '{"silverOnly": true}'::jsonb ELSE i END)
      FROM jsonb_array_elements("published" -> 'items') AS i
      WHERE i ->> 'title' <> 'Secure Payments'), '[]'::jsonb)),
    "draft" = CASE WHEN jsonb_typeof("draft" -> 'items') = 'array' THEN jsonb_set("draft", '{items}', COALESCE((
      SELECT jsonb_agg(CASE WHEN i ->> 'icon' = 'hallmark' THEN i || '{"silverOnly": true}'::jsonb ELSE i END)
      FROM jsonb_array_elements("draft" -> 'items') AS i
      WHERE i ->> 'title' <> 'Secure Payments'), '[]'::jsonb)) ELSE "draft" END
WHERE "key" = 'trust' AND jsonb_typeof("published" -> 'items') = 'array';
--> statement-breakpoint
-- 2. The supplier import starred a few products per collection by itself. Featured is the owner's choice, so start clean.
UPDATE "products" SET "featured" = false WHERE "featured" = true;
