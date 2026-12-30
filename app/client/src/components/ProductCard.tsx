import { Images, Layers, Package, Plus } from 'lucide-react';
import type { Product } from '../lib/types';
import { formatSoles } from '../lib/currency';

interface ProductCardProps {
  product: Product;
  index: number;
  showWholesale: boolean;
  onOpen: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

function getPriceLabel(product: Product): { label: string; isConsult: boolean; prefix?: string } {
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

export default function ProductCard({
  product,
  index,
  showWholesale,
  onOpen,
  onQuickAdd,
}: ProductCardProps) {
  const primaryImage =
    product.images.find((i) => i.is_primary) ?? product.images[0] ?? null;
  const priceInfo = getPriceLabel(product);
  const isDeferred = index >= 4;
  const isAboveFoldCard = index < 2;
  const variantCount = product.variants.length;
  const isBoxed = product.presentation.toLowerCase().includes('en caja');
  const allowsDozen =
    product.presentation.toLowerCase().includes('docena') ||
    product.subtitle.toLowerCase().includes('docena') ||
    product.case_units === 12;
  const shortPresentationLabel = isBoxed
    ? 'En caja'
    : allowsDozen
      ? 'Por unidad o docena'
      : 'Por unidad';
  const previewVariants = product.variants.slice(0, 2);
  const extraVariantsCount = Math.max(0, variantCount - previewVariants.length);

  return (
    <article
      className={`product-card-container group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white shadow-[0_2px_12px_rgba(47,36,30,0.04)] transition-all hover:border-[#d6c5b0] hover:shadow-[0_10px_28px_rgba(47,36,30,0.09)] ${
        isDeferred ? 'card-deferred' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="relative block w-full overflow-hidden bg-[var(--surface-soft)] text-left cursor-pointer focus-visible:outline-offset-[-2px]"
        aria-label={`Ver detalles de ${product.name}`}
      >
        <div className="aspect-square w-full overflow-hidden">
          {primaryImage ? (
            <img
              src={primaryImage.url_thumb}
              alt={primaryImage.alt_text || product.name}
              width={480}
              height={480}
              loading={isAboveFoldCard ? undefined : 'lazy'}
              decoding="async"
              className="product-card-img h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[var(--cocoa)]">
              Sin foto
            </div>
          )}
        </div>

        {/* Corner badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.is_featured && (
            <span className="rounded-full bg-[var(--terracotta)] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              Destacado
            </span>
          )}
          {variantCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--espresso)] shadow-sm backdrop-blur-sm">
              <Layers className="h-3 w-3 text-[var(--olive)]" aria-hidden="true" />
              {variantCount} {product.category_slug === 'bandejas-y-asaderas' ? 'medidas' : 'diseños'}
            </span>
          )}
        </div>

        {product.images.length > 1 && (
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--espresso)]/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            <Images className="h-3 w-3" aria-hidden="true" />
            {product.images.length}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {product.category_name && (
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--olive)]">
            {product.category_name}
          </span>
        )}

        <button
          type="button"
          onClick={() => onOpen(product)}
          className="mt-1 text-left cursor-pointer"
        >
          <h3 className="product-card-title font-semibold text-[var(--espresso)] line-clamp-2 group-hover:text-[var(--terracotta)] transition-colors font-[var(--font-sans)]">
            {product.name}
          </h3>
        </button>

        {product.presentation && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium line-clamp-1 ${
                isBoxed
                  ? 'bg-[#f4ece2] text-[var(--espresso)]'
                  : 'bg-[#f2f5f0] text-[var(--olive)]'
              }`}
            >
              {isBoxed && <Package className="h-3 w-3 shrink-0 text-[var(--terracotta)]" aria-hidden="true" />}
              <span className="truncate">{shortPresentationLabel}</span>
            </span>
          </div>
        )}

        {variantCount > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {previewVariants.map((v) => (
              <span
                key={v.id}
                className="rounded-md border border-[var(--border-warm)] bg-[var(--bg-cream)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cocoa)]"
              >
                {v.label.replace(' cm', '')}
              </span>
            ))}
            {extraVariantsCount > 0 && (
              <span className="rounded-md bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--espresso)]">
                +{extraVariantsCount} más
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p
              className={`product-card-price font-bold ${
                priceInfo.isConsult ? 'text-[var(--olive)]' : 'text-[var(--espresso)]'
              }`}
            >
              {priceInfo.prefix && (
                <span className="text-xs font-medium text-[var(--cocoa)]">{priceInfo.prefix}</span>
              )}
              {priceInfo.label}
            </p>
            {showWholesale && product.price_dozen_cents ? (
              <p className="text-[11px] text-[var(--cocoa)]">
                Docena: {formatSoles(product.price_dozen_cents)}
              </p>
            ) : null}
          </div>

          {variantCount > 0 ? (
            <button
              type="button"
              onClick={() => onOpen(product)}
              className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[var(--terracotta)]/35 bg-[#faf1ec] px-3 min-h-[38px] text-xs font-semibold text-[var(--terracotta-dark)] hover:bg-[var(--terracotta)] hover:text-white transition-colors cursor-pointer"
            >
              Elegir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              aria-label={`Agregar ${product.name} al pedido`}
              className="shrink-0 inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-[var(--terracotta)] text-white hover:bg-[var(--terracotta-dark)] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
