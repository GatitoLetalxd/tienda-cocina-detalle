import type { CartItem } from './types';

const CART_STORAGE_KEY = 'cocina_detalle_cart_v1';

export function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartItem[];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function makeCartKey(productId: number, variantId: number | null): string {
  return `${productId}:${variantId ?? 'base'}`;
}
