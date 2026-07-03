-- LBS: координаты товаров/магазинов + расчётная дата доставки заказов
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS estimated_delivery_at TIMESTAMPTZ;

COMMENT ON COLUMN public.products.latitude IS 'Широта (WGS84) для LBS-сортировки';
COMMENT ON COLUMN public.products.longitude IS 'Долгота (WGS84) для LBS-сортировки';
COMMENT ON COLUMN public.orders.estimated_delivery_at IS 'Ориентировочная дата доставки';

-- geography POINT синхронизируется из lat/lng
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS geo_point extensions.geography(POINT, 4326);

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS geo_point extensions.geography(POINT, 4326);

CREATE OR REPLACE FUNCTION public.sync_product_geo_point()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geo_point := extensions.ST_SetSRID(
      extensions.ST_MakePoint(NEW.longitude, NEW.latitude),
      4326
    )::extensions.geography;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_geo_point ON public.products;
CREATE TRIGGER trg_products_geo_point
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_geo_point();

CREATE OR REPLACE FUNCTION public.sync_store_geo_point()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geo_point := extensions.ST_SetSRID(
      extensions.ST_MakePoint(NEW.longitude, NEW.latitude),
      4326
    )::extensions.geography;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_stores_geo_point ON public.stores;
CREATE TRIGGER trg_stores_geo_point
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_store_geo_point();

CREATE INDEX IF NOT EXISTS idx_products_geo_point
  ON public.products USING GIST (geo_point);

CREATE INDEX IF NOT EXISTS idx_stores_geo_point
  ON public.stores USING GIST (geo_point);

-- Сортировка товаров по расстоянию от пользователя (PostGIS + fallback на lat/lng)
CREATE OR REPLACE FUNCTION public.get_products_sorted_by_distance(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  product_condition TEXT DEFAULT NULL,
  row_limit INT DEFAULT 500
)
RETURNS SETOF public.products
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT p.*
  FROM public.products p
  WHERE p.is_active = TRUE
    AND (product_condition IS NULL OR p.condition = product_condition)
  ORDER BY
    CASE
      WHEN p.geo_point IS NOT NULL THEN
        extensions.ST_Distance(
          p.geo_point,
          extensions.ST_SetSRID(extensions.ST_MakePoint(user_lng, user_lat), 4326)::extensions.geography
        )
      WHEN p.latitude IS NOT NULL AND p.longitude IS NOT NULL THEN
        6371000 * acos(
          LEAST(1.0, GREATEST(-1.0,
            cos(radians(user_lat)) * cos(radians(p.latitude))
            * cos(radians(p.longitude) - radians(user_lng))
            + sin(radians(user_lat)) * sin(radians(p.latitude))
          ))
        )
      ELSE 999999999
    END,
    p.created_at DESC
  LIMIT row_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_products_sorted_by_distance(
  DOUBLE PRECISION,
  DOUBLE PRECISION,
  TEXT,
  INT
) TO anon, authenticated;
