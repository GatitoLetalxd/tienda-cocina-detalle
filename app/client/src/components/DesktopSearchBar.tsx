import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Layers,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Product, ProductVariant, StoreSettings } from '../lib/types';
import { getProductPriceLabel } from '../lib/currency';
import {
  getHighlightSegments,
  getSearchThumb,
  POPULAR_SEARCHES,
  type SearchResult,
} from '../lib/search';
import { buildSearchInquiryMessage, buildWhatsAppLink } from '../lib/whatsapp';

export function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = getHighlightSegments(text, query);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.match ? (
          <mark
            key={idx}
            className="rounded-xs bg-[#f6dfd2] px-0.5 font-semibold text-[var(--espresso)]"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

interface DesktopSearchBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  results: SearchResult[];
  recentSearches: string[];
  onClearRecentSearches: () => void;
  onSelectProduct: (product: Product, variant: ProductVariant | null) => void;
  onCommitSearch: (query: string) => void;
  settings: StoreSettings;
  isInert: boolean;
}

type FlatOption =
  | { kind: 'query'; value: string }
  | { kind: 'product'; product: Product; variant: ProductVariant | null }
  | { kind: 'view_all' };

const MAX_PREVIEW_RESULTS = 6;

export default function DesktopSearchBar({
  searchQuery,
  onSearchChange,
  results,
  recentSearches,
  onClearRecentSearches,
  onSelectProduct,
  onCommitSearch,
  settings,
  isInert,
}: DesktopSearchBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const listboxId = useId();
  const recentsLabelId = useId();
  const popularLabelId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [announcement, setAnnouncement] = useState('');

  const trimmedQuery = searchQuery.trim();
  const previewResults = useMemo(() => results.slice(0, MAX_PREVIEW_RESULTS), [results]);

  const flatOptions = useMemo<FlatOption[]>(() => {
    if (!trimmedQuery) {
      return [
        ...recentSearches.map((value) => ({ kind: 'query' as const, value })),
        ...POPULAR_SEARCHES.map((value) => ({ kind: 'query' as const, value })),
      ];
    }
    if (results.length === 0) {
      return POPULAR_SEARCHES.slice(0, 6).map((value) => ({ kind: 'query' as const, value }));
    }
    return [
      ...previewResults.map((r) => ({
        kind: 'product' as const,
        product: r.product,
        variant: r.matchedVariant,
      })),
      { kind: 'view_all' as const },
    ];
  }, [trimmedQuery, recentSearches, results.length, previewResults]);

  // Reset highlighted option whenever query or dropdown state changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmedQuery, isOpen]);

  // Close dropdown on outside pointerdown
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isOpen]);

  // Close dropdown if page enters inert modal state
  useEffect(() => {
    if (isInert && isOpen) {
      setIsOpen(false);
    }
  }, [isInert, isOpen]);

  // Debounced polite live-region announcement only when active and not inert
  useEffect(() => {
    if (isInert || !isOpen || !trimmedQuery) {
      setAnnouncement('');
      return;
    }
    const timer = window.setTimeout(() => {
      if (results.length === 0) {
        setAnnouncement(`Sin resultados para ${trimmedQuery}`);
      } else if (results.length === 1) {
        setAnnouncement(`Se encontró 1 producto para ${trimmedQuery}`);
      } else {
        setAnnouncement(`Se encontraron ${results.length} productos para ${trimmedQuery}`);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isInert, isOpen, trimmedQuery, results.length]);

  const activateOption = (option: FlatOption) => {
    if (option.kind === 'query') {
      onSearchChange(option.value);
      setIsOpen(true);
      setActiveIndex(-1);
      inputRef.current?.focus();
      return;
    }
    if (option.kind === 'product') {
      setIsOpen(false);
      setActiveIndex(-1);
      onSelectProduct(option.product, option.variant);
      return;
    }
    setIsOpen(false);
    setActiveIndex(-1);
    onCommitSearch(searchQuery);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedQuery) {
      inputRef.current?.focus();
      setIsOpen(true);
      return;
    }
    setIsOpen(false);
    setActiveIndex(-1);
    onCommitSearch(searchQuery);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        if (flatOptions.length > 0) setActiveIndex(0);
        return;
      }
      if (flatOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatOptions.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        if (flatOptions.length > 0) setActiveIndex(flatOptions.length - 1);
        return;
      }
      if (flatOptions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? flatOptions.length - 1 : prev - 1));
      }
      return;
    }

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      // Block premature submit while IME composition is active (incl. Safari WebKit bug 165004)
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      if (isOpen && activeIndex >= 0 && flatOptions[activeIndex]) {
        activateOption(flatOptions[activeIndex]);
      } else {
        setIsOpen(false);
        setActiveIndex(-1);
        if (trimmedQuery) {
          onCommitSearch(searchQuery);
        }
      }
    }
  };

  const activeOptionId =
    isOpen && activeIndex >= 0 && flatOptions[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const waInquiryUrl = buildWhatsAppLink(
    settings.whatsapp_primary,
    buildSearchInquiryMessage(settings.store_name, trimmedQuery)
  );

  return (
    <div
      ref={containerRef}
      className="relative hidden md:block md:flex-1 md:max-w-lg"
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && !containerRef.current?.contains(next)) {
          setIsOpen(false);
        }
      }}
    >
      <search>
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Buscar productos en el catálogo"
          className="relative flex items-center"
        >
          <label htmlFor={inputId} className="visually-hidden">
            Buscar productos en el catálogo
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--cocoa)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar asaderas, chops, tazas, vasos..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            className="search-input-clean w-full min-h-[44px] rounded-full border border-[#dccfc0] bg-white pl-10 pr-24 text-[16px] text-[var(--espresso)] placeholder:text-[#9c8b7f] focus:border-[var(--terracotta)] focus:outline-none focus:ring-2 focus:ring-[var(--terracotta)]/20"
          />

          {searchQuery && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-[4.65rem] flex h-7 w-7 items-center justify-center rounded-full text-[var(--cocoa)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="submit"
            aria-label="Buscar"
            className="absolute right-1.5 inline-flex min-h-[34px] items-center justify-center rounded-full bg-[var(--terracotta)] px-3 text-xs font-semibold text-white hover:bg-[var(--terracotta-dark)] transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </search>

      {/* Dropdown panel */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white shadow-[0_20px_50px_rgba(47,36,30,0.18)]">
          {!trimmedQuery ? (
            <div className="p-4 space-y-3">
              {recentSearches.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span
                    id={recentsLabelId}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--cocoa)]"
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Búsquedas recientes
                  </span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onClearRecentSearches();
                      inputRef.current?.focus();
                    }}
                    className="text-xs font-semibold text-[var(--terracotta)] hover:text-[var(--terracotta-dark)] cursor-pointer"
                  >
                    Borrar
                  </button>
                </div>
              )}

              <div id={listboxId} role="listbox" aria-label="Búsquedas sugeridas" className="space-y-3">
                {recentSearches.length > 0 && (
                  <div
                    role="group"
                    aria-labelledby={recentsLabelId}
                    className="flex flex-wrap gap-1.5"
                  >
                    {recentSearches.map((term, idx) => {
                      const optId = `${listboxId}-opt-${idx}`;
                      const selected = activeIndex === idx;
                      return (
                        <div
                          key={`recent-${term}`}
                          id={optId}
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => activateOption({ kind: 'query', value: term })}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium cursor-pointer transition-colors ${
                            selected
                              ? 'border-[var(--terracotta)] bg-[#faf1ec] text-[var(--terracotta-dark)]'
                              : 'border-[var(--border-warm)] bg-[var(--bg-cream)]/70 text-[var(--espresso)] hover:border-[var(--terracotta)]/50'
                          }`}
                        >
                          <Clock className="h-3 w-3 text-[var(--cocoa)]" aria-hidden="true" />
                          <span>{term}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  <div
                    id={popularLabelId}
                    aria-hidden="true"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--olive)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Lo más buscado
                  </div>
                  <div
                    role="group"
                    aria-labelledby={popularLabelId}
                    className="flex flex-wrap gap-1.5"
                  >
                    {POPULAR_SEARCHES.map((term, i) => {
                      const idx = recentSearches.length + i;
                      const optId = `${listboxId}-opt-${idx}`;
                      const selected = activeIndex === idx;
                      return (
                        <div
                          key={`popular-${term}`}
                          id={optId}
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => activateOption({ kind: 'query', value: term })}
                          className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-xs font-medium cursor-pointer transition-colors ${
                            selected
                              ? 'border-[var(--terracotta)] bg-[var(--terracotta)] text-white'
                              : 'border-[var(--border-warm)] bg-white text-[var(--espresso)] hover:border-[var(--terracotta)]/50 hover:bg-[#faf1ec]'
                          }`}
                        >
                          {term}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : results.length > 0 ? (
            <div>
              <div className="border-b border-[var(--border-warm)] bg-[var(--bg-cream)]/60 px-4 py-2 text-xs font-semibold text-[var(--cocoa)]">
                Encontramos {results.length} {results.length === 1 ? 'producto' : 'productos'}
              </div>

              <ul
                id={listboxId}
                role="listbox"
                aria-label="Productos encontrados"
                className="max-h-[min(65dvh,460px)] divide-y divide-[var(--border-warm)] overflow-y-auto"
              >
                {previewResults.map(({ product, matchedVariant }, idx) => {
                  const thumb = getSearchThumb(product, matchedVariant);
                  const priceInfo = getProductPriceLabel(product, matchedVariant);
                  const optId = `${listboxId}-opt-${idx}`;
                  const selected = activeIndex === idx;
                  return (
                    <li
                      key={product.id}
                      id={optId}
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() =>
                        activateOption({
                          kind: 'product',
                          product,
                          variant: matchedVariant,
                        })
                      }
                      className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                        selected ? 'bg-[#faf1ec]' : 'hover:bg-[var(--bg-cream)]/70'
                      }`}
                    >
                      <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-xl border border-[var(--border-warm)] bg-[var(--surface-soft)]">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            width={52}
                            height={52}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[var(--espresso)]">
                          <HighlightedText text={product.name} query={searchQuery} />
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--cocoa)]">
                          {product.category_name && <span>{product.category_name}</span>}
                          {matchedVariant ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f5f0] px-2 py-0.5 text-[11px] font-medium text-[var(--olive)]">
                              <Layers className="h-3 w-3" aria-hidden="true" />
                              Opción:{' '}
                              <HighlightedText text={matchedVariant.label} query={searchQuery} />
                            </span>
                          ) : product.variants.length > 0 ? (
                            <span className="text-[11px] text-[var(--olive)] font-medium">
                              {product.variants.length}{' '}
                              {product.category_slug === 'bandejas-y-asaderas'
                                ? 'medidas'
                                : 'diseños'}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`text-xs font-bold ${
                            priceInfo.isConsult ? 'text-[var(--olive)]' : 'text-[var(--espresso)]'
                          }`}
                        >
                          {priceInfo.prefix && (
                            <span className="font-medium text-[var(--cocoa)]">
                              {priceInfo.prefix}
                            </span>
                          )}
                          {priceInfo.label}
                        </p>
                      </div>
                    </li>
                  );
                })}

                <li
                  id={`${listboxId}-opt-${previewResults.length}`}
                  role="option"
                  aria-selected={activeIndex === previewResults.length}
                  onMouseEnter={() => setActiveIndex(previewResults.length)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => activateOption({ kind: 'view_all' })}
                  className={`flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-semibold text-[var(--terracotta-dark)] cursor-pointer transition-colors ${
                    activeIndex === previewResults.length
                      ? 'bg-[#f6dfd2]'
                      : 'bg-[var(--bg-cream)]/60 hover:bg-[#faf1ec]'
                  }`}
                >
                  <span>
                    {results.length === 1
                      ? 'Ver este producto en el catálogo'
                      : `Ver los ${results.length} resultados en el catálogo`}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </li>
              </ul>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-[var(--espresso)]">
                  No encontramos «{trimmedQuery}» en el catálogo.
                </p>
                <p className="mt-0.5 text-xs text-[var(--cocoa)]">
                  Prueba con alguna de estas opciones:
                </p>
              </div>

              <div
                id={listboxId}
                role="listbox"
                aria-label="Búsquedas sugeridas"
                className="flex flex-wrap gap-1.5"
              >
                {POPULAR_SEARCHES.slice(0, 6).map((term, idx) => {
                  const selected = activeIndex === idx;
                  return (
                    <div
                      key={`empty-${term}`}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => activateOption({ kind: 'query', value: term })}
                      className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-xs font-medium cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--terracotta)] bg-[var(--terracotta)] text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--espresso)] hover:border-[var(--terracotta)]/50'
                      }`}
                    >
                      {term}
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[var(--border-warm)] pt-3">
                <a
                  href={waInquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseDown={(e) => e.preventDefault()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors no-underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  ¿Buscas algo específico? Consúltanos por WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Polite live region active only when dropdown is open and page is not inert */}
      {!isInert && isOpen && trimmedQuery.length > 0 && (
        <div className="visually-hidden" role="status" aria-live="polite">
          {announcement}
        </div>
      )}
    </div>
  );
}
