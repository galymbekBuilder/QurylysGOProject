import { create } from "zustand";
import type {
  EngineeringFilterState,
  Profile,
  Product,
  CartItem,
  Order,
  RelatedProduct,
  Store,
} from "./types";
import type { AppLang } from "./i18n";
import { EMPTY_ENGINEERING_FILTERS, patchEngineeringFilters } from "./engineering-filters";
import { loadProductsWithFilters, type ProductFilterParams } from "./product-filters";
import { fetchRelatedProductsForCart } from "./cart-recommendations";
import type { GeoCoordinates } from "./geo";
import {
  getCurrentCoordinates,
  getLocationPermissionState,
  type LocationPermissionState,
} from "./location-device";

interface AppState {
  // Auth
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
  updateProfile: (partial: Partial<Profile>) => void;

  // Stores
  stores: Store[];
  setStores: (stores: Store[]) => void;
  addStore: (store: Store) => void;

  // Products
  products: Product[];
  setProducts: (products: Product[]) => void;
  addProduct: (product: Product) => void;
  updateProduct: (productId: string, partial: Partial<Product>) => void;
  removeProduct: (productId: string) => void;

  // Favorites (product IDs)
  favorites: string[];
  setFavorites: (favorites: string[]) => void;
  toggleFavorite: (productId: string) => void;

  // Cart
  cart: CartItem[];
  setCart: (cart: CartItem[]) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  // Цифровой прораб — рекомендации в корзине
  foremanRecommendations: RelatedProduct[];
  setForemanRecommendations: (items: RelatedProduct[]) => void;
  refreshForemanRecommendations: () => Promise<void>;

  // Orders
  orders: Order[];
  setOrders: (orders: Order[]) => void;
  addOrder: (order: Order) => void;

  // Search history
  searchHistory: string[];
  setSearchHistory: (queries: string[]) => void;
  addSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;

  // City filter
  selectedCity: string;
  setSelectedCity: (city: string) => void;

  // LBS / геолокация
  userLocation: GeoCoordinates | null;
  locationPermission: LocationPermissionState;
  refreshUserLocation: () => Promise<GeoCoordinates | null>;

  // Engineering smart filters (JSONB technical_specs)
  engineeringFilters: EngineeringFilterState;
  setEngineeringFilters: (partial: Partial<EngineeringFilterState>) => void;
  resetEngineeringFilters: () => void;
  fetchFilteredProducts: (params: ProductFilterParams) => Promise<Product[]>;

  // Theme
  isDark: boolean;
  setIsDark: (dark: boolean) => void;

  // Язык до входа (и fallback)
  preferredLanguage: AppLang;
  setPreferredLanguage: (lang: AppLang) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Auth
  profile: null,
  setProfile: (profile) =>
    set((state) => ({
      profile,
      preferredLanguage: profile?.language ?? state.preferredLanguage,
    })),
  updateProfile: (partial) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...partial } : null,
    })),

  // Stores
  stores: [],
  setStores: (stores) => set({ stores }),
  addStore: (store) => set((state) => ({ stores: [...state.stores, store] })),

  // Products
  products: [],
  setProducts: (products) => set({ products }),
  addProduct: (product) =>
    set((state) => ({ products: [product, ...state.products] })),
  updateProduct: (productId, partial) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === productId ? { ...p, ...partial } : p
      ),
    })),
  removeProduct: (productId) =>
    set((state) => ({
      products: state.products.filter((p) => p.id !== productId),
    })),

  // Favorites
  favorites: [],
  setFavorites: (favorites) => set({ favorites }),
  toggleFavorite: (productId) =>
    set((state) => ({
      favorites: state.favorites.includes(productId)
        ? state.favorites.filter((id) => id !== productId)
        : [...state.favorites, productId],
    })),

  // Cart
  cart: [],
  setCart: (cart) => {
    set({ cart });
    void get().refreshForemanRecommendations();
  },
  addToCart: (item) => {
    set((state) => {
      const existing = state.cart.find(
        (c) => c.product_id === item.product_id
      );
      if (existing) {
        return {
          cart: state.cart.map((c) =>
            c.product_id === item.product_id
              ? { ...c, quantity: c.quantity + item.quantity }
              : c
          ),
        };
      }
      return { cart: [...state.cart, item] };
    });
    void get().refreshForemanRecommendations();
  },
  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((c) => c.product_id !== productId),
    }));
    void get().refreshForemanRecommendations();
  },
  updateCartQuantity: (productId, quantity) => {
    set((state) => ({
      cart:
        quantity <= 0
          ? state.cart.filter((c) => c.product_id !== productId)
          : state.cart.map((c) =>
              c.product_id === productId ? { ...c, quantity } : c
            ),
    }));
    void get().refreshForemanRecommendations();
  },
  clearCart: () => {
    set({ cart: [], foremanRecommendations: [] });
  },

  foremanRecommendations: [],
  setForemanRecommendations: (foremanRecommendations) => set({ foremanRecommendations }),
  refreshForemanRecommendations: async () => {
    const { cart } = get();
    if (!cart.length) {
      set({ foremanRecommendations: [] });
      return;
    }
    try {
      const items = await fetchRelatedProductsForCart(cart, get().products);
      set({ foremanRecommendations: items });
    } catch {
      set({ foremanRecommendations: [] });
    }
  },

  // Orders
  orders: [],
  setOrders: (orders) => set({ orders }),
  addOrder: (order) =>
    set((state) => ({ orders: [order, ...state.orders] })),

  // Search history
  searchHistory: [],
  setSearchHistory: (searchHistory) => set({ searchHistory }),
  addSearchHistory: (query) =>
    set((state) => ({
      searchHistory: [
        query,
        ...state.searchHistory.filter((q) => q !== query),
      ].slice(0, 10),
    })),
  clearSearchHistory: () => set({ searchHistory: [] }),

  // City
  selectedCity: "Все города",
  setSelectedCity: (city) => set({ selectedCity: city }),

  // LBS
  userLocation: null,
  locationPermission: "unknown",
  refreshUserLocation: async () => {
    const permission = await getLocationPermissionState();
    const coords = await getCurrentCoordinates();
    set({
      userLocation: coords,
      locationPermission: coords ? "granted" : permission,
    });
    return coords;
  },

  // Engineering filters
  engineeringFilters: { ...EMPTY_ENGINEERING_FILTERS },
  setEngineeringFilters: (partial) =>
    set((state) => ({
      engineeringFilters: patchEngineeringFilters(state.engineeringFilters, partial),
    })),
  resetEngineeringFilters: () =>
    set({ engineeringFilters: { ...EMPTY_ENGINEERING_FILTERS } }),
  fetchFilteredProducts: async (params) => loadProductsWithFilters(params),

  // Theme
  isDark: false,
  setIsDark: (isDark) => set({ isDark }),

  preferredLanguage: "kz",
  setPreferredLanguage: (lang) => set({ preferredLanguage: lang }),
}));
