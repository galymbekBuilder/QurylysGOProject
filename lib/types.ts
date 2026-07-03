export type UserType = "user" | "seller";

export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  user_type: UserType;
  city: string;
  avatar_url?: string;
  business_name?: string;
  business_inn?: string;
  delivery_address?: string;
  payment_method: "cash" | "card";
  card_number?: string;
  card_expiry?: string;
  card_cvv?: string;
  language: "ru" | "kz" | "en";
  theme: "light" | "dark";
  created_at: string;
}

/** Инженерные характеристики в JSONB-поле `technical_specs` таблицы products */
export interface ProductTechnicalSpecs {
  /** Подкатегория товара: rebar, sheet, pipe, cement и т.д. */
  subcategory?: string;
  /** Государственный технический стандарт РК */
  st_rk?: string;
  /** @deprecated используйте diameter_mm */
  diameter?: string | number;
  diameter_mm?: string | number;
  thickness_mm?: string | number;
  width_mm?: string | number;
  outer_diameter_mm?: string | number;
  wall_thickness_mm?: string | number;
  profile_number?: string;
  side_a_mm?: string | number;
  side_b_mm?: string | number;
  steel_grade?: string;
  strength_grade?: string;
  cement_grade?: string;
  cement_type?: string;
  mix_type?: string;
  brick_format?: string;
  brick_strength?: string;
  fraction?: string;
  material_type?: string;
  thread_size?: string;
  length_mm?: string | number;
  strength_class?: string;
  cross_section_mm2?: string | number;
  nominal_current_a?: string | number;
  voltage_v?: string | number;
  nominal_pressure_bar?: string | number;
  power_kw?: string | number;
  flow_rate_m3h?: string | number;
  wear_class?: string;
  tile_size?: string;
  coverage_m2_per_l?: string | number;
  volume_l?: string | number;
  profile_wave?: string;
  coating_type?: string;
  radiator_sections?: string | number;
  density?: string | number;
  moisture?: string | number;
  grade?: string;
  [key: string]: string | number | undefined;
}

export interface EngineeringFilterState {
  subcategory: string | null;
  stRk: string | null;
  values: Record<string, string | null>;
}

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  city: string;
  phone: string;
  email: string;
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
}

export interface Product {
  id: string;
  seller_id: string;
  store_id?: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: "new" | "used" | "rent";
  /** For condition === "rent": price per hour in ₸ */
  rental_hourly_rate?: number | null;
  seller_type: "private" | "business";
  city: string;
  address?: string | null;
  phone: string;
  contact_person: string;
  wholesale: boolean;
  article_number: string;
  rating: number;
  reviews_count: number;
  is_free: boolean;
  is_active?: boolean;
  created_at: string;
  view_count?: number;
  technical_specs?: ProductTechnicalSpecs | null;
  latitude?: number | null;
  longitude?: number | null;
  distance_km?: number | null;
  // Joined fields
  seller_name?: string;
  store_name?: string;
  images?: ProductImage[];
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  order: number;
}

export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

/** Рекомендация «Цифровой прораб» из RPC get_related_products */
export interface RelatedProduct {
  id: string;
  title: string;
  price: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  user_id: string;
  total_price: number;
  delivery_city: string;
  delivery_cost: number;
  delivery_address: string;
  status: "processing" | "in_transit" | "delivered";
  payment_method: "cash" | "card";
  estimated_delivery_at?: string | null;
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  product?: Product;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  text: string;
  created_at: string;
  user_name?: string;
}

export interface SearchHistoryItem {
  id: string;
  user_id: string;
  query: string;
  created_at: string;
}

export interface DirectConversation {
  id: string;
  product_id: string;
  user_a: string;
  user_b: string;
  created_by: string;
  last_message?: string;
  last_message_at: string;
  created_at: string;
}

export interface DirectMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at?: string | null;
}
