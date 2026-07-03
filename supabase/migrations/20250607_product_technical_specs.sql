-- Инженерные характеристики товара (СТ РК, диаметр, марка прочности и т.д.)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS technical_specs JSONB NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.products.technical_specs IS
  'Инженерные характеристики: st_rk, diameter, strength_grade, density, moisture, grade и др.';

CREATE INDEX IF NOT EXISTS idx_products_technical_specs
  ON public.products USING GIN (technical_specs);
