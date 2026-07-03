-- StroyMarket: просмотры объявлений + RPC для безопасного инкремента
-- Скопируйте весь файл в новый SQL-запрос в Supabase и выполните.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.increment_product_view(p_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.products
  SET view_count = COALESCE(view_count, 0) + 1
  WHERE id = p_id AND is_active = true;
$$;

GRANT EXECUTE ON FUNCTION public.increment_product_view(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.increment_product_view(uuid) TO authenticated;

COMMENT ON FUNCTION public.increment_product_view(uuid) IS
  'Увеличивает счётчик просмотров карточки товара (вызывается из приложения при открытии объявления).';

-- Пример: сумма продаж продавца за текущий календарный месяц (по позициям заказов с его товарами).
-- Требует политик RLS, позволяющих продавцу читать order_items по своим product_id (или вызов через service role / Edge Function).
/*
SELECT COALESCE(SUM(oi.price * oi.quantity), 0) AS revenue_month_kzt
FROM public.order_items oi
JOIN public.products p ON p.id = oi.product_id
WHERE p.seller_id = auth.uid()
  AND oi.created_at >= date_trunc('month', timezone('utc', now()))
  AND oi.created_at < date_trunc('month', timezone('utc', now())) + interval '1 month';
*/
