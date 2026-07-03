import { supabase } from "./supabase";

export type OrderInsertPayload = {
  user_id: string;
  total_price: number;
  delivery_city: string;
  delivery_cost: number;
  delivery_address: string;
  status: string;
  payment_method: "cash" | "card";
  estimated_delivery_at?: string;
};

export async function insertOrderWithDelivery(payload: OrderInsertPayload) {
  let { data, error } = await supabase
    .from("orders")
    .insert(payload)
    .select()
    .single();

  if (error?.message?.includes("estimated_delivery_at")) {
    const { estimated_delivery_at: _drop, ...retry } = payload;
    ({ data, error } = await supabase
      .from("orders")
      .insert(retry)
      .select()
      .single());
  }

  return { data, error };
}
