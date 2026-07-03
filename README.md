# QurulysGO

Мобильный маркетплейс строительных материалов и инструментов для Казахстана — для покупателей и продавцов.

## ✨ Возможности

- **Каталог с 16 категориями** — металлопрокат, стройматериалы, инструменты, электрика, сантехника и другие
- **Инженерные фильтры** — поиск по ГОСТ, диаметру, марке стали, толщине и другим техническим характеристикам
- **Цифровой прораб** — умные рекомендации сопутствующих товаров в корзине на основе выбранных материалов
- **LBS-сортировка** — геолокация автоматически определяет город и сортирует объявления по расстоянию до продавца
- **Мессенджер** — прямые чаты между покупателем и продавцом прямо из карточки товара
- **Дашборд продавца** — аналитика: просмотры, продажи, статистика объявлений с графиками

## 🛠 Стек

| Технология | Назначение |
|---|---|
| ⚛️ React Native 0.81 | Кросс-платформенный UI (iOS / Android) |
| 🚀 Expo SDK 54 + Expo Router | Сборка, навигация файловой структуры |
| 🐘 Supabase | PostgreSQL, Auth, Storage, RLS, Realtime |
| 🎨 NativeWind 4 (Tailwind CSS) | Утилитарные стили |
| 🐻 Zustand | Глобальный стейт-менеджмент |
| 🔷 TypeScript | Строгая типизация |
| 📊 react-native-chart-kit | Графики в дашборде продавца |
| 🗺️ expo-location | Геолокация устройства |

## 🚀 Быстрый старт

```bash
git clone https://github.com/your-username/QurulysGO.git
cd QurulysGO
npm install
cp .env.example .env.local
# Заполни .env.local своими ключами Supabase
npm run start
```

Открой приложение через **Expo Go** (iOS / Android) или симулятор.

### Другие команды

```bash
npm run android   # запустить на Android
npm run ios       # запустить на iOS
npm run web       # запустить в браузере
```

## 📁 Структура проекта

```
QurulysGO/
├── app/                        # Маршруты (Expo Router)
│   ├── (auth)/                 # Экраны авторизации (вход, регистрация)
│   ├── (tabs)/                 # Главные вкладки
│   │   ├── index.tsx           # Главная — каталог товаров
│   │   ├── favorites.tsx       # Избранное
│   │   ├── cart.tsx            # Корзина с «Цифровым прорабом»
│   │   ├── create.tsx          # Создание объявления
│   │   └── profile.tsx         # Профиль пользователя / продавца
│   ├── messages/               # Мессенджер (список чатов + чат)
│   ├── product/                # Карточка товара и редактирование
│   └── seller-dashboard.tsx    # Дашборд продавца
├── components/                 # Переиспользуемые компоненты
│   ├── ProductCard.tsx         # Карточка товара
│   ├── ForemanRecommendations.tsx  # «Цифровой прораб»
│   ├── DeliveryEstimateRow.tsx # Оценка срока доставки
│   ├── EngineeringSpecsFields.tsx  # Инженерные характеристики
│   └── HomeSearchModal.tsx     # Поиск с историей
├── lib/                        # Бизнес-логика и утилиты
│   ├── store.ts                # Zustand — глобальный стейт
│   ├── supabase.ts             # Клиент Supabase
│   ├── types.ts                # Типы TypeScript
│   ├── i18n.ts                 # Мультиязычность (ru / kz / en)
│   ├── geo.ts                  # Геолокация и расстояния (Haversine)
│   ├── delivery-estimate.ts    # Расчёт сроков доставки
│   ├── engineering-catalog.ts  # Каталог инженерных характеристик
│   ├── cart-recommendations.ts # Рекомендации «Цифрового прораба»
│   └── constants.ts            # Категории, города, цвета
├── supabase/
│   └── migrations/             # SQL-миграции (дельты)
├── supabase-migration.sql      # Базовая схема БД
└── assets/                     # Иконки, сплэш
```

## 🔑 Переменные окружения

Скопируй `.env.example` → `.env.local` и заполни значения:

| Переменная | Описание | Где получить |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | URL проекта Supabase | [supabase.com](https://supabase.com) → Project Settings → API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Публичный anon-ключ | Там же → `anon` / `public` |

## 🗄️ База данных

Перед запуском выполни `supabase-migration.sql` в SQL Editor своего Supabase-проекта.  
Дополнительные миграции находятся в `supabase/migrations/`.

Основные таблицы:

- **profiles** — расширение `auth.users` (тип пользователя: покупатель / продавец, язык, тема)
- **products** — объявления с геолокацией, JSONB техническими характеристиками, фото
- **stores** — магазины продавцов с координатами
- **orders / order_items** — заказы и позиции
- **direct_conversations / direct_messages** — мессенджер
- **favorites / cart_items** — избранное и корзина

## 📝 Лицензия

MIT
