-- Цифровой прораб: сопутствующие товары по категории / подкатегории
CREATE OR REPLACE FUNCTION public.get_related_products(current_product_id UUID)
RETURNS TABLE (
  id UUID,
  title TEXT,
  price NUMERIC,
  image_url TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category TEXT;
  v_subcategory TEXT;
BEGIN
  SELECT
    p.category,
    COALESCE(p.technical_specs->>'subcategory', '')
  INTO v_category, v_subcategory
  FROM public.products p
  WHERE p.id = current_product_id
    AND p.is_active = TRUE;

  IF v_category IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH matched_rules AS (
    SELECT DISTINCT
      r.target_category,
      r.target_subcategory,
      r.title_pattern
    FROM (
      VALUES
        ('materials', 'brick', 'materials', 'cement', NULL::TEXT),
        ('materials', 'brick', 'materials', 'dry-mix', '%сетк%'),
        ('materials', 'brick', 'fasteners', NULL, '%сетк%'),
        ('metal-rolling', 'rebar', 'materials', 'cement', NULL::TEXT),
        ('metal-rolling', 'rebar', 'materials', 'dry-mix', NULL::TEXT),
        ('materials', 'cement', 'materials', 'aggregate', NULL::TEXT),
        ('materials', 'concrete', 'materials', 'aggregate', NULL::TEXT),
        ('plumbing', 'ppr-pipe', 'plumbing', 'fitting', NULL::TEXT),
        ('plumbing', 'ppr-pipe', 'plumbing', 'faucet', NULL::TEXT),
        ('finishing', 'tile', 'materials', 'dry-mix', '%клей%'),
        ('finishing', 'tile', 'finishing', 'plaster', NULL::TEXT),
        ('finishing', 'laminate', 'finishing', 'plaster', NULL::TEXT),
        ('electrical', 'cable', 'electrical', 'breaker', NULL::TEXT),
        ('electrical', 'cable', 'electrical', 'socket', NULL::TEXT),
        ('paint', 'paint', 'paint', 'primer', NULL::TEXT),
        ('paint', 'enamel', 'paint', 'primer', NULL::TEXT),
        ('roofing', 'corrugated-sheet', 'fasteners', 'screw', NULL::TEXT),
        ('roofing', 'corrugated-sheet', 'fasteners', 'bolt', NULL::TEXT),
        ('roofing', 'metal-tile', 'fasteners', 'screw', NULL::TEXT),
        ('heating', 'radiator', 'heating', 'heating-pipe', NULL::TEXT),
        ('heating', 'boiler', 'heating', 'heating-pipe', NULL::TEXT),
        ('materials', NULL, 'materials', 'cement', NULL::TEXT),
        ('metal-rolling', NULL, 'materials', 'cement', NULL::TEXT),
        ('plumbing', NULL, 'plumbing', 'fitting', NULL::TEXT),
        ('electrical', NULL, 'electrical', 'breaker', NULL::TEXT),
        ('finishing', NULL, 'materials', 'dry-mix', NULL::TEXT),
        ('paint', NULL, 'paint', 'primer', NULL::TEXT),
        ('roofing', NULL, 'fasteners', 'screw', NULL::TEXT)
    ) AS r(
      src_category,
      src_subcategory,
      target_category,
      target_subcategory,
      title_pattern
    )
    WHERE r.src_category = v_category
      AND (
        r.src_subcategory IS NULL
        OR r.src_subcategory = v_subcategory
      )
  )
  SELECT DISTINCT ON (p.id)
    p.id,
    p.title,
    p.price,
    img.url AS image_url
  FROM public.products p
  INNER JOIN matched_rules mr ON p.category = mr.target_category
  LEFT JOIN LATERAL (
    SELECT pi.url
    FROM public.product_images pi
    WHERE pi.product_id = p.id
    ORDER BY pi."order" ASC NULLS LAST
    LIMIT 1
  ) img ON TRUE
  WHERE p.is_active = TRUE
    AND p.id <> current_product_id
    AND (
      (
        mr.target_subcategory IS NOT NULL
        AND COALESCE(p.technical_specs->>'subcategory', '') = mr.target_subcategory
      )
      OR (
        mr.title_pattern IS NOT NULL
        AND p.title ILIKE mr.title_pattern
      )
      OR (
        mr.target_subcategory IS NULL
        AND mr.title_pattern IS NULL
      )
    )
  ORDER BY p.id, p.created_at DESC
  LIMIT 8;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_related_products(UUID) TO anon, authenticated;

COMMENT ON FUNCTION public.get_related_products(UUID) IS
  'Возвращает сопутствующие строительные материалы для товара в корзине (Цифровой прораб).';
