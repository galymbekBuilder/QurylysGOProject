import type { Product, Review } from "./types";
import { USER_ARCHIVE_IMAGES, USER_ARCHIVE_IMAGE_POOL } from "./user-archive-images";

type SeedTemplate = {
  title: string;
  description: string;
  category: Product["category"];
  keyword: string;
  basePrice: number;
  sellerType: Product["seller_type"];
  condition: Product["condition"];
  wholesale: boolean;
};

const CITIES = [
  "Алматы",
  "Астана",
  "Шымкент",
  "Караганда",
  "Актобе",
  "Павлодар",
  "Атырау",
  "Костанай",
] as const;

const CITY_ADDRESSES: Record<string, string> = {
  Алматы: "проспект Абая, 44",
  Астана: "проспект Кабанбай Батыра, 12",
  Шымкент: "проспект Тауке хана, 35",
  Караганда: "улица Бухар-Жырау, 50",
  Актобе: "проспект Абилкайыр хана, 67",
  Павлодар: "улица Торайгырова, 28",
  Атырау: "проспект Исатая Тайманова, 15",
  Костанай: "улица Аль-Фараби, 77",
};

function addressForCity(city: string, index = 0) {
  const street = CITY_ADDRESSES[city] || "центральная улица, 1";
  return `${city}, ${street}${index ? `, павильон ${index + 1}` : ""}`;
}

const SELLERS = [
  { id: "mock-seller-1", name: "Алибек К.", phone: "+7 (701) 234-56-78" },
  { id: "mock-seller-2", name: "СтройМаг", phone: "+7 (727) 234-56-78" },
  { id: "mock-seller-3", name: "СтройОптТорг", phone: "+7 (717) 123-45-67" },
  { id: "mock-seller-4", name: "Электро-Маркет", phone: "+7 (725) 345-67-89" },
  { id: "mock-seller-5", name: "Дмитрий С.", phone: "+7 (778) 456-78-90" },
  { id: "mock-seller-6", name: "Сергей В.", phone: "+7 (702) 567-89-01" },
] as const;

const SEED_TEMPLATES: SeedTemplate[] = [
  {
    title: "Шуруповерт аккумуляторный 18V, 2 АКБ",
    description:
      "Комплект для монтажа и сборки: 2 аккумулятора, зарядка и кейс. Подходит для дома и стройки.",
    category: "hand-tools",
    keyword: "cordless-drill-tool",
    basePrice: 34900,
    sellerType: "private",
    condition: "used",
    wholesale: false,
  },
  {
    title: "Сухая смесь для стяжки пола, 25 кг",
    description:
      "Универсальная сухая смесь для внутренних работ. Ровный слой, быстрое схватывание, хорошая адгезия.",
    category: "materials",
    keyword: "dry-mix-construction-bag",
    basePrice: 3200,
    sellerType: "business",
    condition: "new",
    wholesale: true,
  },
  {
    title: "Смеситель для кухни латунный, высокий излив",
    description:
      "Надежный смеситель с керамическим картриджем. Подходит для ежедневного интенсивного использования.",
    category: "plumbing",
    keyword: "faucet",
    basePrice: 17900,
    sellerType: "business",
    condition: "new",
    wholesale: false,
  },
  {
    title: "Кабель медный ВВГнг 3x1.5, бухта",
    description:
      "Электрокабель для скрытой и открытой проводки. Плотная изоляция, стабильное качество жил.",
    category: "electrical",
    keyword: "electrical",
    basePrice: 18900,
    sellerType: "business",
    condition: "new",
    wholesale: true,
  },
  {
    title: "Лестница алюминиевая 3 секции",
    description:
      "Складная лестница для ремонта и фасадных работ. Легкая, прочная, с противоскользящими опорами.",
    category: "inventory",
    keyword: "ladder",
    basePrice: 52000,
    sellerType: "private",
    condition: "used",
    wholesale: false,
  },
  {
    title: "Минеральная вата для утепления фасада",
    description:
      "Плиты для теплоизоляции стен и перекрытий. Хорошая плотность и шумопоглощение.",
    category: "roofing",
    keyword: "insulation",
    basePrice: 8600,
    sellerType: "business",
    condition: "new",
    wholesale: true,
  },
  {
    title: "Краска фасадная влагостойкая 14 кг",
    description:
      "Покрытие для наружных работ с устойчивостью к УФ и влаге. Хорошо ложится в 2 слоя.",
    category: "paint",
    keyword: "facade-paint-bucket",
    basePrice: 12800,
    sellerType: "business",
    condition: "new",
    wholesale: false,
  },
  {
    title: "Дверь межкомнатная МДФ с фурнитурой",
    description:
      "Комплект двери для квартиры и офиса. Полотно, коробка и базовая фурнитура в наборе.",
    category: "doors-windows",
    keyword: "interior-wooden-door",
    basePrice: 45500,
    sellerType: "private",
    condition: "used",
    wholesale: false,
  },
  {
    title: "Крепежный набор: анкера и саморезы",
    description:
      "Набор крепежа для черновых и чистовых работ. Разные размеры в удобной коробке.",
    category: "fasteners",
    keyword: "screws",
    basePrice: 6900,
    sellerType: "business",
    condition: "new",
    wholesale: true,
  },
  {
    title: "Тепловентилятор строительный 3 кВт",
    description:
      "Для прогрева помещений и сушки стен. Несколько режимов мощности и защита от перегрева.",
    category: "heating",
    keyword: "heater",
    basePrice: 24200,
    sellerType: "private",
    condition: "used",
    wholesale: false,
  },
];

function makeImageSet(productId: string, keyword: string, count = 2) {
  const base = Array.from({ length: count }).map((_, i) => {
    const idx = Math.abs(
      Array.from(`${productId}-${keyword}-${i}`).reduce(
        (acc, ch) => acc + ch.charCodeAt(0),
        0
      )
    );
    const fromPool = USER_ARCHIVE_IMAGE_POOL[idx % USER_ARCHIVE_IMAGE_POOL.length];
    return {
      id: `${productId}-img-${i + 1}`,
      product_id: productId,
      url: fromPool,
      order: i,
    };
  });
  return base;
}

function createSeedProduct(index: number): Product {
  const t = SEED_TEMPLATES[index % SEED_TEMPLATES.length];
  const seller = SELLERS[index % SELLERS.length];
  const city = CITIES[index % CITIES.length];
  const id = `mock-${100 + index}`;
  const price = Math.max(1500, t.basePrice + ((index % 5) - 2) * 1300);
  const seller_type = t.sellerType;

  // Make at least 4 "deal" cards guaranteed.
  const isDeal = index < 4;
  const is_free = index === 0;

  const images = makeImageSet(id, t.keyword, index % 3 === 0 ? 3 : 2);
  if (t.title.startsWith("Шуруповерт") && USER_ARCHIVE_IMAGES.screwdriver) {
    images[0] = {
      id: `${id}-img-user-1`,
      product_id: id,
      url: USER_ARCHIVE_IMAGES.screwdriver,
      order: 0,
    };
  }
  if (t.title.startsWith("Краска фасадная") && USER_ARCHIVE_IMAGES.paint) {
    images[0] = {
      id: `${id}-img-user-2`,
      product_id: id,
      url: USER_ARCHIVE_IMAGES.paint,
      order: 0,
    };
  }

  return {
    id,
    seller_id: seller.id,
    store_id: seller_type === "business" ? `mock-store-${(index % 3) + 1}` : undefined,
    title: `${t.title} ${index + 1}`,
    description: `${t.description} Город: ${city}.`,
    price: is_free ? 0 : isDeal ? Math.min(price, 9000) : price,
    category: t.category,
    condition: t.condition,
    seller_type,
    city,
    address: addressForCity(city, index % 6),
    phone: seller.phone,
    contact_person: seller_type === "business" ? "Менеджер" : seller.name,
    wholesale: t.wholesale || index % 7 === 0,
    article_number: `ART-${100 + index}`,
    rating: Number((4.1 + ((index % 9) * 0.1)).toFixed(1)),
    reviews_count: 5 + ((index * 3) % 180),
    is_free,
    created_at: `2026-01-${String((index % 27) + 1).padStart(2, "0")}`,
    seller_name: seller.name,
    store_name: seller_type === "business" ? `${seller.name} ${city}` : undefined,
    images,
    view_count: 80 + index * 9,
    is_active: true,
  };
}

const BASE_PRODUCTS: Product[] = ([
  {
    id: "mock-1",
    seller_id: "mock-seller-1",
    title: "Перфоратор Bosch GBH 2-26 DRE",
    description:
      "Профессиональный перфоратор Bosch с патроном SDS-plus. Мощность 800 Вт, энергия удара 2,7 Дж. Отличное состояние, в комплекте кейс и набор буров.",
    price: 45000,
    category: "hand-tools",
    condition: "used",
    seller_type: "private",
    city: "Алматы",
    phone: "+7 (701) 234-56-78",
    contact_person: "Алибек",
    wholesale: false,
    article_number: "ART-001",
    rating: 4.7,
    reviews_count: 12,
    is_free: false,
    created_at: "2025-12-01",
    seller_name: "Алибек К.",
  },
  {
    id: "mock-2",
    seller_id: "mock-seller-2",
    store_id: "mock-store-1",
    title: "Ламинат FloorStep Studio 33 класс, дуб натуральный",
    description:
      "Высококачественный ламинат 33 класса. Толщина 12 мм, фаска 4V. Подходит для жилых и коммерческих помещений. Оптом скидки.",
    price: 3200,
    category: "finishing",
    condition: "new",
    seller_type: "business",
    city: "Алматы",
    phone: "+7 (727) 234-56-78",
    contact_person: "Менеджер",
    wholesale: true,
    article_number: "ART-002",
    rating: 4.9,
    reviews_count: 47,
    is_free: false,
    created_at: "2025-12-05",
    seller_name: "СтройМаг",
    store_name: "СтройМаг Алматы",
  },
  {
    id: "mock-3",
    seller_id: "mock-seller-3",
    title: "Цемент M500 портландцемент, 50 кг",
    description:
      "Портландцемент марки М500. 1 мешок 50 кг. Отгрузка от 10 мешков. Доставка по городу.",
    price: 4500,
    category: "materials",
    condition: "new",
    seller_type: "business",
    city: "Астана",
    phone: "+7 (717) 123-45-67",
    contact_person: "Менеджер",
    wholesale: true,
    article_number: "ART-003",
    rating: 4.5,
    reviews_count: 89,
    is_free: false,
    created_at: "2025-12-10",
    seller_name: "СтройОптТорг",
    store_name: "СтройОпт Астана",
  },
  {
    id: "mock-4",
    seller_id: "mock-seller-1",
    title: "Дверь металлическая входная б/у",
    description:
      "Металлическая входная дверь, ширина 90 см, высота 200 см. Есть небольшие царапины. Самовывоз.",
    price: 0,
    category: "doors-windows",
    condition: "used",
    seller_type: "private",
    city: "Алматы",
    phone: "+7 (701) 234-56-78",
    contact_person: "Алибек",
    wholesale: false,
    article_number: "ART-004",
    rating: 0,
    reviews_count: 0,
    is_free: true,
    created_at: "2025-12-12",
    seller_name: "Алибек К.",
  },
  {
    id: "mock-5",
    seller_id: "mock-seller-4",
    store_id: "mock-store-2",
    title: "Кабель ВВГнг-LS 3x2.5мм², 100м",
    description:
      "Кабель медный силовой. Тип ВВГнг-LS, не распространяет горение. 3 жилы по 2,5 мм². Барабан 100 метров.",
    price: 28000,
    category: "electrical",
    condition: "new",
    seller_type: "business",
    city: "Шымкент",
    phone: "+7 (725) 345-67-89",
    contact_person: "Электро-Маркет",
    wholesale: true,
    article_number: "ART-005",
    rating: 4.8,
    reviews_count: 33,
    is_free: false,
    created_at: "2025-12-15",
    seller_name: "Электро-Маркет",
    store_name: "Электро-Маркет",
  },
  {
    id: "mock-6",
    seller_id: "mock-seller-5",
    title: "Набор ручных инструментов 108 предметов",
    description:
      "Универсальный набор ручных инструментов: гаечные ключи, отвертки, плоскогубцы, молоток, рулетка. Кейс в комплекте.",
    price: 15000,
    category: "hand-tools",
    condition: "new",
    seller_type: "private",
    city: "Алматы",
    phone: "+7 (778) 456-78-90",
    contact_person: "Дмитрий",
    wholesale: false,
    article_number: "ART-006",
    rating: 4.3,
    reviews_count: 8,
    is_free: false,
    created_at: "2025-12-18",
    seller_name: "Дмитрий С.",
  },
  {
    id: "mock-7",
    seller_id: "mock-seller-2",
    store_id: "mock-store-1",
    title: "Краска интерьерная Dulux белая 10 л",
    description:
      "Интерьерная краска для стен и потолков. Белая матовая. Расход 10 м²/л. Моющаяся.",
    price: 12500,
    category: "paint",
    condition: "new",
    seller_type: "business",
    city: "Алматы",
    phone: "+7 (727) 234-56-78",
    contact_person: "Менеджер",
    wholesale: false,
    article_number: "ART-007",
    rating: 4.6,
    reviews_count: 21,
    is_free: false,
    created_at: "2025-12-20",
    seller_name: "СтройМаг",
    store_name: "СтройМаг Алматы",
  },
  {
    id: "mock-8",
    seller_id: "mock-seller-6",
    title: "Трубы ПВХ для водоснабжения DN50 (10 м)",
    description:
      "ПВХ трубы для холодного водоснабжения, диаметр 50 мм, длина 10 м. Продаю остаток после ремонта.",
    price: 3800,
    category: "plumbing",
    condition: "new",
    seller_type: "private",
    city: "Астана",
    phone: "+7 (702) 567-89-01",
    contact_person: "Сергей",
    wholesale: false,
    article_number: "ART-008",
    rating: 0,
    reviews_count: 0,
    is_free: false,
    created_at: "2025-12-22",
    seller_name: "Сергей В.",
  },
] as Product[]).map((p, i): Product => ({
  ...p,
  address: p.address || addressForCity(p.city, i),
  images: makeImageSet(p.id, SEED_TEMPLATES[i % SEED_TEMPLATES.length].keyword, 2),
  view_count: 60 + i * 7,
  is_active: true,
}));

const GENERATED_PRODUCTS: Product[] = Array.from({ length: 100 }, (_, i) =>
  createSeedProduct(i)
);

export const MOCK_PRODUCTS: Product[] = [...BASE_PRODUCTS, ...GENERATED_PRODUCTS];

export const MOCK_REVIEWS: Review[] = [
  {
    id: "rev-1",
    product_id: "mock-1",
    user_id: "user-1",
    rating: 5,
    text: "Отличный перфоратор! Работает как новый, бурит бетон без проблем.",
    created_at: "2025-12-05",
    user_name: "Нурлан",
  },
  {
    id: "rev-2",
    product_id: "mock-1",
    user_id: "user-2",
    rating: 4,
    text: "Хороший инструмент за эти деньги. Небольшой люфт патрона, но работает нормально.",
    created_at: "2025-12-08",
    user_name: "Асхат",
  },
  {
    id: "rev-3",
    product_id: "mock-2",
    user_id: "user-3",
    rating: 5,
    text: "Качество ламината отличное. Укладка простая. Рекомендую!",
    created_at: "2025-12-10",
    user_name: "Арина",
  },
  {
    id: "rev-4",
    product_id: "mock-2",
    user_id: "user-4",
    rating: 5,
    text: "Брали 200 м² для офиса. Доставили быстро, качество соответствует описанию.",
    created_at: "2025-12-15",
    user_name: "Компания Алма",
  },
];
