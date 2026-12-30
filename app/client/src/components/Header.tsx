import { Search, ShoppingBag, X } from 'lucide-react';

interface HeaderProps {
  storeName: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export default function Header({
  storeName,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
}: HeaderProps) {

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--bg-cream)]/95 backdrop-blur-md">
      <div className="bg-[var(--espresso)] px-4 py-1.5 text-center text-[11px] font-medium text-[#f5ede2] sm:text-xs">
        Delivery en Puerto Maldonado · Envíos a provincias por Shalom, Olva y Marvisur · Aceptamos Yape y Plin
      </div>
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <a
            href="/"
            className="flex items-center gap-2.5 text-[var(--espresso)] no-underline shrink-0"
          >
            <img
              src="/brand/logo-emblem.webp"
              alt="Logo Cocina & Detalle"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)] object-cover shadow-sm"
            />
            <div className="leading-tight">
              <span className="block font-[var(--font-display)] text-lg font-bold tracking-tight sm:text-xl">
                {storeName}
              </span>
              <span className="block text-[11px] font-medium text-[var(--cocoa)]">
                Puerto Maldonado · Perú
              </span>
            </div>
          </a>

          {/* Semantic <search> landmark */}
          <search className="order-3 w-full md:order-2 md:max-w-md md:flex-1">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="relative flex items-center"
              role="search"
              aria-label="Buscar productos en el catálogo"
            >
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--cocoa)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar tazas, vasos, chops, asaderas..."
                aria-label="Buscar productos"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="w-full min-h-[44px] rounded-full border border-[#dccfc0] bg-white pl-10 pr-10 text-[16px] text-[var(--espresso)] placeholder:text-[#9c8b7f] focus:border-[var(--terracotta)] focus:outline-none focus:ring-2 focus:ring-[var(--terracotta)]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--cocoa)] hover:bg-[var(--surface-soft)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>
          </search>

          {/* Actions */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <button
              type="button"
              onClick={onOpenCart}
              className="btn-touch relative inline-flex items-center gap-2 rounded-full bg-[var(--espresso)] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#41322a] transition-colors cursor-pointer"
              aria-label={`Abrir carrito (${cartCount} productos)`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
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
