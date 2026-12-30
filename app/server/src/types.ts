export interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: number;
  product_id: number;
  label: string;
  sku: string;
  dimensions_label: string;
  price_retail_cents: number;
  price_dozen_cents: number | null;
  price_case_cents: number | null;
  stock_qty: number;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: number;
  product_id: number;
  variant_id: number | null;
  file_full: string;
  file_thumb: string;
  alt_text: string;
  is_primary: number;
  sort_order: number;
  created_at: string;
}

export interface ProductRow {
  id: number;
  category_id: number | null;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  material: string;
  presentation: string;
  dimensions_label: string;
  sku: string;
  price_retail_cents: number;
  price_dozen_cents: number | null;
  price_case_cents: number | null;
  case_units: number | null;
  stock_qty: number;
  is_featured: number;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductDTO extends Omit<ProductRow, 'is_featured' | 'is_active'> {
  is_featured: boolean;
  is_active: boolean;
  category_name: string | null;
  category_slug: string | null;
  variants: Array<Omit<ProductVariantRow, 'is_active'> & { is_active: boolean }>;
  images: Array<Omit<ProductImageRow, 'is_primary'> & { is_primary: boolean; url_full: string; url_thumb: string }>;
}

export interface CategoryDTO extends Omit<CategoryRow, 'is_active'> {
  is_active: boolean;
  product_count?: number;
}

export interface StoreSettingsMap {
  store_name: string;
  store_tagline: string;
  whatsapp_primary: string;
  whatsapp_secondary: string;
  location_label: string;
  delivery_pm_note: string;
  shipping_province_note: string;
  pickup_note: string;
  show_wholesale_prices: string;
  [key: string]: string;
}

export interface AppConfig {
  port: number;
  host: string;
  cookieSecure: boolean;
  dbPath: string;
  uploadsDir: string;
  adminUsername: string;
  adminPassword: string;
  sessionDays: number;
  corsOrigin: string;
  maxUploadBytes: number;
  disableRateLimit?: boolean;
  logger?: boolean;
}
