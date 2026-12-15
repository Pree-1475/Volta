-- The supplier document cuts some cells short ("Base Metal: Co", "92.5 Silve"). A cut-off value is not data, and the
-- shop would show it as a material and offer it as a filter. Only the two whole values are kept.
UPDATE "products"
SET "material" = '',
    "attributes" = CASE WHEN "attributes" -> 'material' = jsonb_build_array("material") THEN "attributes" - 'material' ELSE "attributes" END
WHERE "material" <> ''
  AND "material" NOT IN ('Copper Alloy', '92.5 Silver')
  AND ('Copper Alloy' LIKE "material" || '%' OR '92.5 Silver' LIKE "material" || '%' OR "material" = 'Product URL');
