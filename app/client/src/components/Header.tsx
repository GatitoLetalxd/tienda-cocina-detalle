import { Search, ShoppingBag } from 'lucide-react';
import type { Product, ProductVariant, StoreSettings } from '../lib/types';
import type { SearchResult } from '../lib/search';
import DesktopSearchBar from './DesktopSearchBar';

interface HeaderProps {
  storeName: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: SearchResult[];
  recentSearches: string[];
  onClearRecentSearches: () => void;
  onSelectProduct: (product: Product, variant: ProductVariant | null) => void;
  onCommitSearch: (query: string) => void;
  onOpenMobileSearch: () => void;
  settings: StoreSettings;
  isSearchInert: boolean;
  cartCount: number;
  onOpenCart: () => void;
}

export default function Header({
  storeName,
  searchQuery,
  onSearchChange,
  searchResults,
  recentSearches,
  onClearRecentSearches,
  onSelectProduct,
  onCommitSearch,
  onOpenMobileSearch,
  settings,
  isSearchInert,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const hasActiveSearch = searchQuery.trim().length > 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--bg-cream)]/95 backdrop-blur-md">
      <div className="bg-[var(--espresso)] px-4 py-1.5 text-center text-[11px] font-medium text-[#f5ede2] sm:text-xs">
        Delivery en Puerto Maldonado · Envíos a provincias por Shalom, Olva y Marvisur · Aceptamos Yape y Plin
      </div>
      <div className="mx-auto max-w-7xl px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center justify-between gap-2 md:gap-4">
          {/* Brand */}
          <a
            href="/"
            className="flex min-w-0 items-center gap-2 sm:gap-2.5 text-[var(--espresso)] no-underline shrink md:shrink-0"
          >
            <img
              src="/brand/logo-emblem.webp"
              alt="Logo Cocina & Detalle"
              width={44}
              height={44}
              className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)] object-cover shadow-sm sm:h-11 sm:w-11"
            />
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-[var(--font-display)] text-[15px] font-bold tracking-tight sm:text-xl">
                {storeName}
              </span>
              <span className="block truncate text-[10px] font-medium text-[var(--cocoa)] sm:text-[11px]">
                Puerto Maldonado · Perú
              </span>
            </div>
          </a>

          {/* Desktop inline predictive search */}
          <DesktopSearchBar
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            results={searchResults}
            recentSearches={recentSearches}
            onClearRecentSearches={onClearRecentSearches}
            onSelectProduct={onSelectProduct}
            onCommitSearch={onCommitSearch}
            settings={settings}
            isInert={isSearchInert}
          />

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Mobile single-icon search trigger */}
            <button
              type="button"
              onClick={onOpenMobileSearch}
              aria-label={hasActiveSearch ? 'Buscar productos (búsqueda activa)' : 'Buscar productos'}
              className="md:hidden relative flex h-11 w-11 items-center justify-center rounded-full border border-[#dccfc0] bg-white text-[var(--espresso)] shadow-sm hover:border-[var(--terracotta)] hover:bg-[#faf1ec] transition-colors cursor-pointer"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
              {hasActiveSearch && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--terracotta)]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--espresso)] px-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#41322a] transition-colors cursor-pointer sm:gap-2 sm:px-4"
              aria-label={`Abrir carrito (${cartCount} productos)`}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Pedido</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--terracotta)] px-1.5 text-xs font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
