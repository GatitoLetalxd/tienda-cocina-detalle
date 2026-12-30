export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  label: string;
  sku: string;
  dimensions_label: string;
  price_retail_cents: number;
  price_dozen_cents: number | null;
  price_case_cents: number | null;
  stock_qty: number;
  is_active: boolean;
  sort_order: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  variant_id: number | null;
  file_full: string;
  file_thumb: string;
  url_full: string;
  url_thumb: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface Product {
  id: number;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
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
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface StoreSettings {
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

export interface CatalogResponse {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
}

export interface CartItem {
  key: string;
  productId: number;
  productSlug: string;
  productName: string;
  variantId: number | null;
  variantLabel: string | null;
  sku: string;
  presentation: string;
  unitPriceCents: number;
  quantity: number;
  thumbUrl: string;
}

export type DeliveryMethod = 'delivery_pm' | 'province' | 'pickup';
export type PaymentMethod = 'yape_plin' | 'transfer' | 'cash';

export interface OrderCustomerDetails {
  customerName: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  reference: string;
  provinceCity: string;
  agency: 'Shalom' | 'Olva Courier' | 'Marvisur' | 'Otra agencia';
  agencyOther: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface AdminUser {
  id: number;
  username: string;
}
