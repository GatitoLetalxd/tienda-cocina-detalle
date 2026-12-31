import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  Layers,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Category, Product, ProductVariant, StoreSettings } from '../lib/types';
import { getProductPriceLabel } from '../lib/currency';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';
import { getSearchThumb, POPULAR_SEARCHES, type SearchResult } from '../lib/search';
import { buildSearchInquiryMessage, buildWhatsAppLink } from '../lib/whatsapp';
import { HighlightedText } from './DesktopSearchBar';

export interface MobileSearchDialogHandle {
  open: () => void;
  close: () => void;
}

interface MobileSearchDialogProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  results: SearchResult[];
  categories: Category[];
  categoryThumbs: Record<string, string>;
  recentSearches: string[];
  onClearRecentSearches: () => void;
  onSelectProduct: (product: Product, variant: ProductVariant | null) => void;
  onSelectCategory: (slug: string) => void;
  onCommitSearch: (query: string) => void;
  onOpenChange: (open: boolean) => void;
  settings: StoreSettings;
}

const MobileSearchDialog = forwardRef<MobileSearchDialogHandle, MobileSearchDialogProps>(
  function MobileSearchDialog(
    {
      searchQuery,
      onSearchChange,
      results,
      categories,
      categoryThumbs,
      recentSearches,
      onClearRecentSearches,
      onSelectProduct,
      onSelectCategory,
      onCommitSearch,
      onOpenChange,
      settings,
    },
    ref
  ) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const titleId = useId();
    const mobileInputId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [announcement, setAnnouncement] = useState('');

    const trimmedQuery = searchQuery.trim();

    useImperativeHandle(ref, () => ({
      open() {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (!dialog.open) {
          dialog.showModal();
        }
        setIsOpen(true);
        onOpenChange(true);
        // Focus synchronously inside user gesture so mobile keyboards open reliably
        inputRef.current?.focus();
      },
      close() {
        const dialog = dialogRef.current;
        if (dialog?.open) {
          dialog.close();
        }
      },
    }));

    useEffect(() => {
      if (!isOpen || !trimmedQuery) {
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
    }, [isOpen, trimmedQuery, results.length]);

    const handleNativeClose = () => {
      setIsOpen(false);
      onOpenChange(false);
    };

    const handleCommitAndClose = (query: string) => {
      dialogRef.current?.close();
      onCommitSearch(query);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!trimmedQuery) {
        inputRef.current?.focus();
        return;
      }
      handleCommitAndClose(searchQuery);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        // Block premature submit while IME composition is active (incl. Safari WebKit bug 165004)
        if (event.nativeEvent.isComposing || event.keyCode === 229) {
          return;
        }
        if (trimmedQuery) {
          handleCommitAndClose(searchQuery);
        }
      }
    };

    const waInquiryUrl = buildWhatsAppLink(
      settings.whatsapp_primary,
      buildSearchInquiryMessage(settings.store_name, trimmedQuery)
    );

    return (
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby={titleId}
        className="search-mobile-dialog"
        onClose={handleNativeClose}
        onClick={handleDialogBackdropClick}
      >
        <div className="flex h-full flex-col">
          <h1 id={titleId} className="visually-hidden">
            Buscar productos
          </h1>

          {/* Top search header */}
          <div className="shrink-0 flex items-center gap-2 border-b border-[var(--border-warm)] bg-white px-3 py-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar buscador"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--espresso)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <form
              onSubmit={handleSubmit}
              role="search"
              aria-label="Buscar productos en el catálogo"
              className="relative flex flex-1 items-center gap-1.5"
            >
              <label htmlFor={mobileInputId} className="visually-hidden">
                Buscar productos
              </label>
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  id={mobileInputId}
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Buscar productos..."
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="search-input-clean w-full min-h-[44px] rounded-full border border-[#dccfc0] bg-[var(--bg-cream)]/70 pl-3.5 pr-10 text-[16px] text-[var(--espresso)] placeholder:text-[#8f7e72] focus:border-[var(--terracotta)] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      inputRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-[var(--cocoa)] hover:bg-[var(--surface-soft)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                aria-label="Ver resultados en el catálogo"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--terracotta)] text-white hover:bg-[var(--terracotta-dark)] transition-colors cursor-pointer"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* Scrollable results / suggestions body */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            {!trimmedQuery ? (
              <div className="space-y-6">
                {recentSearches.length > 0 && (
                  <section aria-label="Búsquedas recientes" className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="inline-flex items-center gap-1.5 font-[var(--font-sans)] text-xs font-semibold uppercase tracking-wide text-[var(--cocoa)]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Búsquedas recientes
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          onClearRecentSearches();
                          inputRef.current?.focus();
                        }}
                        className="min-h-[36px] px-2 text-xs font-semibold text-[var(--terracotta)] hover:text-[var(--terracotta-dark)] cursor-pointer"
                      >
                        Borrar
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term) => (
                        <button
                          key={`m-recent-${term}`}
                          type="button"
                          onClick={() => {
                            onSearchChange(term);
                            inputRef.current?.focus();
                          }}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-white px-3.5 text-sm font-medium text-[var(--espresso)] active:bg-[#faf1ec] cursor-pointer"
                        >
                          <Clock className="h-3.5 w-3.5 text-[var(--cocoa)]" aria-hidden="true" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section aria-label="Lo más buscado" className="space-y-2.5">
                  <h2 className="inline-flex items-center gap-1.5 font-[var(--font-sans)] text-xs font-semibold uppercase tracking-wide text-[var(--olive)]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Lo más buscado
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((term) => (
                      <button
                        key={`m-popular-${term}`}
                        type="button"
                        onClick={() => {
                          onSearchChange(term);
                          inputRef.current?.focus();
                        }}
                        className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--border-warm)] bg-white px-4 text-sm font-medium text-[var(--espresso)] active:border-[var(--terracotta)] active:bg-[#faf1ec] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </section>

                {categories.length > 0 && (
                  <section aria-label="Explorar por categoría" className="space-y-2.5">
                    <h2 className="font-[var(--font-sans)] text-xs font-semibold uppercase tracking-wide text-[var(--cocoa)]">
                      Explorar por categoría
                    </h2>
                    <ul className="grid grid-cols-1 gap-2">
                      {categories.map((cat) => {
                        const thumb = categoryThumbs[cat.slug];
                        return (
                          <li key={cat.id}>
                            <button
                              type="button"
                              onClick={() => {
                                dialogRef.current?.close();
                                onSelectCategory(cat.slug);
                              }}
                              className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5 text-left active:bg-[var(--bg-cream)] cursor-pointer"
                            >
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  width={40}
                                  height={40}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-10 w-10 shrink-0 rounded-full border border-[var(--border-warm)] bg-[var(--surface-soft)] object-cover"
                                />
                              ) : (
                                <div className="h-10 w-10 shrink-0 rounded-full bg-[var(--surface-soft)]" />
                              )}
                              <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--espresso)]">
                                {cat.name}
                              </span>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-[var(--cocoa)]"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--cocoa)]">
                    {results.length}{' '}
                    {results.length === 1 ? 'producto encontrado' : 'productos encontrados'}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCommitAndClose(searchQuery)}
                    className="min-h-[36px] text-xs font-semibold text-[var(--terracotta-dark)] hover:underline cursor-pointer"
                  >
                    Ver en catálogo
                  </button>
                </div>

                <ul className="divide-y divide-[var(--border-warm)] overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white">
                  {results.map(({ product, matchedVariant }) => {
                    const thumb = getSearchThumb(product, matchedVariant);
                    const priceInfo = getProductPriceLabel(product, matchedVariant);
                    return (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => {
                            // Close search modal first so two modal <dialog> elements never stack
                            dialogRef.current?.close();
                            onSelectProduct(product, matchedVariant);
                          }}
                          className="flex min-h-[72px] w-full items-center gap-3 p-3 text-left hover:bg-[var(--bg-cream)]/60 active:bg-[#faf1ec] cursor-pointer"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--border-warm)] bg-[var(--surface-soft)]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                width={56}
                                height={56}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--espresso)]">
                              <HighlightedText text={product.name} query={searchQuery} />
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--cocoa)]">
                              {product.category_name && <span>{product.category_name}</span>}
                              {matchedVariant && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f5f0] px-2 py-0.5 text-[11px] font-medium text-[var(--olive)]">
                                  <Layers className="h-3 w-3" aria-hidden="true" />
                                  Opción:{' '}
                                  <HighlightedText
                                    text={matchedVariant.label}
                                    query={searchQuery}
                                  />
                                </span>
                              )}
                            </div>
                            <p
                              className={`mt-1 text-xs font-bold ${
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

                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-[var(--cocoa)]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="pb-4">
                  <button
                    type="button"
                    onClick={() => handleCommitAndClose(searchQuery)}
                    className="btn-touch inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--terracotta-dark)] cursor-pointer"
                  >
                    <span>
                      {results.length === 1
                        ? 'Ver este producto en el catálogo'
                        : `Ver los ${results.length} resultados en el catálogo`}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-5 space-y-4">
                <div>
                  <p className="text-base font-semibold text-[var(--espresso)]">
                    No encontramos «{trimmedQuery}» en el catálogo.
                  </p>
                  <p className="mt-1 text-sm text-[var(--cocoa)]">
                    Prueba tocando una de estas búsquedas sugeridas:
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.slice(0, 6).map((term) => (
                    <button
                      key={`m-empty-${term}`}
                      type="button"
                      onClick={() => {
                        onSearchChange(term);
                        inputRef.current?.focus();
                      }}
                      className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-cream)]/60 px-4 text-sm font-medium text-[var(--espresso)] active:bg-[#faf1ec] cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>

                <div className="border-t border-[var(--border-warm)] pt-4">
                  <a
                    href={waInquiryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-touch flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors no-underline"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    ¿Buscas algo específico? Consúltanos por WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Live region kept inside active top-layer dialog */}
          {isOpen && trimmedQuery.length > 0 && (
            <div className="visually-hidden" role="status" aria-live="polite">
              {announcement}
            </div>
          )}
        </div>
      </dialog>
    );
  }
);

export default MobileSearchDialog;
