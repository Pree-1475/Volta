-- The supplier import wrote "Brass / Alloy" as the material where the catalogue named no base metal. That was a
-- guess, not data, and shoppers read it as a claim about the piece. Clear it so the product page simply omits it.
UPDATE "products"
SET "material" = '',
    "attributes" = CASE WHEN "attributes" -> 'material' = '["Brass / Alloy"]'::jsonb THEN "attributes" - 'material' ELSE "attributes" END
WHERE "material" = 'Brass / Alloy';
