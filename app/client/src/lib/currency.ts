import type { Product, ProductVariant } from './types';

export function formatSoles(cents: number): string {
  if (!cents || cents <= 0) {
    return 'Consultar precio';
  }
  return `S/ ${(cents / 100).toFixed(2)}`;
}

export function getProductPriceLabel(
  product: Product,
  variant?: ProductVariant | null
): { label: string; isConsult: boolean; prefix?: string } {
  if (variant) {
    const cents = variant.price_retail_cents || product.price_retail_cents;
    return cents > 0
      ? { label: formatSoles(cents), isConsult: false }
      : { label: 'Consultar precio', isConsult: true };
  }
  if (product.variants.length > 0) {
    const prices = product.variants
      .map((v) => v.price_retail_cents || product.price_retail_cents)
      .filter((p) => p > 0);
    if (prices.length === 0) {
      return { label: 'Consultar precio', isConsult: true };
    }
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (min === max) {
      return { label: formatSoles(min), isConsult: false };
    }
    return { label: formatSoles(min), isConsult: false, prefix: 'Desde ' };
  }
  if (product.price_retail_cents > 0) {
    return { label: formatSoles(product.price_retail_cents), isConsult: false };
  }
  return { label: 'Consultar precio', isConsult: true };
}

export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toFixed(2);
}

export function inputToCents(raw: string): number {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return 0;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function inputToOptionalCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(',', '.');
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('51') && digits.length === 11 ? digits.slice(2) : digits;
  if (local.length === 9) {
    return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return raw;
}
