import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  X,
  ZoomIn,
} from 'lucide-react';
import type { Product, ProductVariant, StoreSettings } from '../lib/types';
import { formatPhoneDisplay, formatSoles } from '../lib/currency';
import { buildSingleProductMessage, buildWhatsAppLink } from '../lib/whatsapp';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';

interface ProductDetailDialogProps {
  product: Product | null;
  initialVariantId?: number | null;
  settings: StoreSettings;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant | null, quantity: number) => void;
}

export default function ProductDetailDialog({
  product,
  initialVariantId = null,
  settings,
  onClose,
  onAddToCart,
}: ProductDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const programmaticTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<number | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (product) {
      const matchedVariantId =
        initialVariantId != null && product.variants.some((v) => v.id === initialVariantId)
          ? initialVariantId
          : (product.variants[0]?.id ?? null);
      const matchedSlide =
        matchedVariantId != null
          ? Math.max(
              0,
              product.images.findIndex((img) => img.variant_id === matchedVariantId)
            )
          : 0;
      setSelectedVariantId(matchedVariantId);
      setActiveSlide(matchedSlide);
      setQuantity(1);
      setZoomOpen(false);
      if (!dialog.open) {
        dialog.showModal();
      }
      const raf = window.requestAnimationFrame(() => {
        const el = galleryRef.current;
        if (!el) return;
        programmaticTargetRef.current = matchedSlide;
        if (programmaticTimerRef.current !== null) {
          window.clearTimeout(programmaticTimerRef.current);
        }
        programmaticTimerRef.current = window.setTimeout(() => {
          programmaticTargetRef.current = null;
          programmaticTimerRef.current = null;
        }, 250);
        // Temporarily override CSS scroll-behavior: smooth and scroll-snap so mount jump lands instantly
        el.style.scrollBehavior = 'auto';
        el.style.scrollSnapType = 'none';
        el.scrollLeft = matchedSlide * el.clientWidth;
        window.requestAnimationFrame(() => {
          el.style.scrollBehavior = '';
          el.style.scrollSnapType = '';
        });
      });
      return () => window.cancelAnimationFrame(raf);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product, initialVariantId]);

  useEffect(() => {
    const lb = lightboxRef.current;
    if (!lb) return;
    if (zoomOpen && !lb.open) {
      lb.showModal();
    } else if (!zoomOpen && lb.open) {
      lb.close();
    }
  }, [zoomOpen]);

  // Redirect focus if a gallery prev/next button becomes disabled while focused
  useEffect(() => {
    if (!product || product.images.length <= 1) return;
    if (activeSlide === 0 && document.activeElement === prevBtnRef.current) {
      nextBtnRef.current?.focus();
    } else if (
      activeSlide >= product.images.length - 1 &&
      document.activeElement === nextBtnRef.current
    ) {
      prevBtnRef.current?.focus();
    }
  }, [activeSlide, product]);

  // Cleanup programmatic scroll guard timer on unmount
  useEffect(() => {
    return () => {
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
    };
  }, []);

  const selectedVariant = useMemo(() => {
    if (!product || !selectedVariantId) return null;
    return product.variants.find((v) => v.id === selectedVariantId) ?? null;
  }, [product, selectedVariantId]);

  const variantLinkedImagesCount = useMemo(() => {
    if (!product || !selectedVariantId) return 0;
    return product.images.filter((img) => img.variant_id === selectedVariantId).length;
  }, [product, selectedVariantId]);

  const syncVariantFromSlide = (slideIdx: number) => {
    if (!product) return;
    const img = product.images[slideIdx];
    if (img?.variant_id && img.variant_id !== selectedVariantId) {
      setSelectedVariantId(img.variant_id);
    }
  };

  const scrollToSlide = (idx: number, syncVariant = true) => {
    const el = galleryRef.current;
    if (!product) return;
    const clamped = Math.max(0, Math.min(idx, product.images.length - 1));
    setActiveSlide(clamped);
    if (syncVariant) {
      syncVariantFromSlide(clamped);
    }
    if (el) {
      programmaticTargetRef.current = clamped;
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = window.setTimeout(() => {
        programmaticTargetRef.current = null;
        programmaticTimerRef.current = null;
      }, 650);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollTo({ left: clamped * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariantId(variant.id);
    if (!product) return;
    const matchingIndex = product.images.findIndex((img) => img.variant_id === variant.id);
    if (matchingIndex !== -1) {
      scrollToSlide(matchingIndex, false);
    }
  };

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (programmaticTargetRef.current !== null) {
      if (idx === programmaticTargetRef.current) {
        programmaticTargetRef.current = null;
        if (programmaticTimerRef.current !== null) {
          window.clearTimeout(programmaticTimerRef.current);
          programmaticTimerRef.current = null;
        }
      }
      return;
    }
    if (idx !== activeSlide) {
      setActiveSlide(idx);
      syncVariantFromSlide(idx);
    }
  };

  const handleClose = () => {
    setZoomOpen(false);
    dialogRef.current?.close();
    onClose();
  };

  if (!product) {
    return (
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-label="Detalle del producto"
        className="product-dialog"
        onClose={onClose}
        onClick={handleDialogBackdropClick}
      />
    );
  }

  const unitCents = selectedVariant
    ? selectedVariant.price_retail_cents || product.price_retail_cents
    : product.price_retail_cents;
  const showWholesale = settings.show_wholesale_prices === '1';
  const rawCode = selectedVariant?.sku || product.sku;
  const publicModelCode = rawCode && !rawCode.toUpperCase().startsWith('CD-') ? rawCode : '';
  const activeImage = product.images[activeSlide] ?? product.images[0] ?? null;

  const waMsg = buildSingleProductMessage(settings.store_name, product, selectedVariant, quantity);
  const waPrimaryUrl = buildWhatsAppLink(settings.whatsapp_primary, waMsg);
  const waSecondaryUrl = settings.whatsapp_secondary
    ? buildWhatsAppLink(settings.whatsapp_secondary, waMsg)
    : '';

  return (
    <>
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="product-dialog-title"
        className="product-dialog"
        onClose={onClose}
        onClick={handleDialogBackdropClick}
      >
        <div className="relative">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar detalle del producto"
            className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-warm)] bg-white/95 text-[var(--espresso)] shadow-sm hover:bg-[var(--surface-soft)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Swipeable Gallery */}
            <div className="bg-[var(--surface-soft)] p-3 sm:p-5 flex flex-col justify-between">
              <div className="relative overflow-hidden rounded-xl border border-[var(--border-warm)] bg-[#fbf8f3]">
                <div
                  ref={galleryRef}
                  onScroll={handleGalleryScroll}
                  className="swipe-gallery"
                  role="region"
                  aria-label="Fotos del producto"
                >
                  {product.images.length > 0 ? (
                    product.images.map((img, idx) => (
                      <div key={img.id} className="swipe-slide aspect-square flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSlide(idx);
                            setZoomOpen(true);
                          }}
                          aria-label={`Ampliar foto ${idx + 1} de ${product.name}`}
                          className="h-full w-full cursor-zoom-in focus-visible:outline-offset-[-4px]"
                        >
                          <img
                            src={img.url_full}
                            alt={img.alt_text || `${product.name} foto ${idx + 1}`}
                            width={1024}
                            height={1024}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            fetchPriority={idx === 0 ? undefined : 'low'}
                            decoding="async"
                            className="h-full w-full object-contain"
                          />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="swipe-slide aspect-square flex items-center justify-center text-sm text-[var(--cocoa)]">
                      Sin foto por ahora
                    </div>
                  )}
                </div>

                {activeImage && (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="Ampliar foto"
                    className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-[var(--espresso)] shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5 text-[var(--terracotta)]" aria-hidden="true" />
                    Ampliar
                  </button>
                )}

                {product.images.length > 1 && (
                  <>
                    <button
                      ref={prevBtnRef}
                      type="button"
                      onClick={() => scrollToSlide(activeSlide - 1)}
                      disabled={activeSlide === 0}
                      aria-label="Foto anterior"
                      className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[var(--espresso)] shadow-md disabled:opacity-35 hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      ref={nextBtnRef}
                      type="button"
                      onClick={() => scrollToSlide(activeSlide + 1)}
                      disabled={activeSlide >= product.images.length - 1}
                      aria-label="Foto siguiente"
                      className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[var(--espresso)] shadow-md disabled:opacity-35 hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-[var(--espresso)]/75 px-2.5 py-0.5 text-xs font-medium text-white">
                      {activeSlide + 1} / {product.images.length}
                    </span>
                  </>
                )}
              </div>

              {/* Dots + Thumbnails */}
              {product.images.length > 1 && (
                <div className="mt-3">
                  <div className="flex justify-center gap-1.5 sm:hidden" aria-hidden="true">
                    {product.images.map((img, idx) => (
                      <span
                        key={img.id}
                        className={`h-2 rounded-full transition-all ${
                          idx === activeSlide ? 'w-5 bg-[var(--terracotta)]' : 'w-2 bg-[#cbbba9]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                    {product.images.map((img, idx) => {
                      const isCurrent = idx === activeSlide;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => scrollToSlide(idx)}
                          aria-label={`Ver foto ${idx + 1}: ${img.alt_text || product.name}`}
                          aria-pressed={isCurrent}
                          className={`shrink-0 h-14 w-14 overflow-hidden rounded-lg border-2 bg-white transition-all cursor-pointer ${
                            isCurrent
                              ? 'border-[var(--terracotta)] shadow-sm'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img.url_thumb}
                            alt=""
                            width={56}
                            height={56}
                            loading="lazy"
                            fetchPriority="low"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-center text-[11px] text-[var(--cocoa)] sm:hidden">
                    Desliza para ver más fotos o tócala para ampliarla
                  </p>
                </div>
              )}
            </div>

            {/* Info & Purchase Options */}
            <div className="flex flex-col p-5 sm:p-6">
              {product.category_name && (
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--olive)]">
                  {product.category_name}
                </span>
              )}
              <h2
                id="product-dialog-title"
                className="mt-1 pr-8 text-2xl font-bold leading-tight text-[var(--espresso)]"
              >
                {product.name}
              </h2>
              {product.subtitle && (
                <p className="mt-1 text-sm text-[var(--cocoa)]">{product.subtitle}</p>
              )}

              {/* Price */}
              <div className="mt-4 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)] px-4 py-3">
                <p
                  className={`text-2xl font-bold ${
                    unitCents > 0 ? 'text-[var(--espresso)]' : 'text-[var(--olive)]'
                  }`}
                >
                  {formatSoles(unitCents)}
                </p>
                {unitCents <= 0 && (
                  <p className="mt-0.5 text-xs text-[var(--cocoa)]">
                    Agrégalo a tu pedido o escríbenos por WhatsApp y te pasamos el precio al momento.
                  </p>
                )}
                {showWholesale && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--cocoa)]">
                    {(selectedVariant?.price_dozen_cents ?? product.price_dozen_cents) ? (
                      <span>
                        Docena:{' '}
                        <strong className="text-[var(--espresso)]">
                          {formatSoles(selectedVariant?.price_dozen_cents ?? product.price_dozen_cents ?? 0)}
                        </strong>
                      </span>
                    ) : null}
                    {(selectedVariant?.price_case_cents ?? product.price_case_cents) ? (
                      <span>
                        Caja{product.case_units ? ` (${product.case_units} u.)` : ''}:{' '}
                        <strong className="text-[var(--espresso)]">
                          {formatSoles(selectedVariant?.price_case_cents ?? product.price_case_cents ?? 0)}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Variants selector */}
              {product.variants.length > 0 && (
                <fieldset className="mt-5">
                  <legend className="text-sm font-semibold text-[var(--espresso)]">
                    {product.category_slug === 'bandejas-y-asaderas'
                      ? 'Escoge la medida:'
                      : 'Escoge el diseño:'}
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const active = variant.id === selectedVariantId;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleSelectVariant(variant)}
                          aria-pressed={active}
                          className={`rounded-xl border px-3.5 min-h-[42px] text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--terracotta)] bg-[var(--terracotta)] text-white shadow-sm'
                              : 'border-[#d7c9b8] bg-white text-[var(--espresso)] hover:border-[var(--terracotta)]'
                          }`}
                        >
                          {variant.label}
                        </button>
                      );
                    })}
                  </div>
                  {variantLinkedImagesCount > 1 && (
                    <p className="mt-1.5 text-xs text-[var(--olive)]">
                      Este diseño tiene {variantLinkedImagesCount} fotos (frente y reverso). Desliza para ver ambas.
                    </p>
                  )}
                </fieldset>
              )}

              {/* Description & specs */}
              {product.description && (
                <p className="mt-4 text-sm leading-relaxed text-[var(--cocoa)]">
                  {product.description}
                </p>
              )}

              <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                {product.presentation && (
                  <div className="rounded-lg bg-[var(--surface-soft)]/70 p-2.5">
                    <dt className="font-semibold text-[var(--espresso)]">Presentación</dt>
                    <dd className="mt-0.5 text-[var(--cocoa)]">{product.presentation}</dd>
                  </div>
                )}
                {product.material && (
                  <div className="rounded-lg bg-[var(--surface-soft)]/70 p-2.5">
                    <dt className="font-semibold text-[var(--espresso)]">Material</dt>
                    <dd className="mt-0.5 text-[var(--cocoa)]">{product.material}</dd>
                  </div>
                )}
                {(selectedVariant?.dimensions_label || product.dimensions_label) && (
                  <div className="rounded-lg bg-[var(--surface-soft)]/70 p-2.5">
                    <dt className="font-semibold text-[var(--espresso)]">Medidas o capacidad</dt>
                    <dd className="mt-0.5 text-[var(--cocoa)]">
                      {selectedVariant?.dimensions_label || product.dimensions_label}
                    </dd>
                  </div>
                )}
                {publicModelCode && (
                  <div className="rounded-lg bg-[var(--surface-soft)]/70 p-2.5">
                    <dt className="font-semibold text-[var(--espresso)]">Modelo</dt>
                    <dd className="mt-0.5 text-[var(--cocoa)]">{publicModelCode}</dd>
                  </div>
                )}
              </dl>

              {/* Quantity + Actions */}
              <div className="mt-auto pt-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-[#d7c9b8] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Quitar uno"
                      className="btn-touch flex w-12 items-center justify-center text-[var(--espresso)] hover:bg-[var(--surface-soft)] rounded-l-xl cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-base font-semibold" aria-live="polite">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                      aria-label="Sumar uno"
                      className="btn-touch flex w-12 items-center justify-center text-[var(--espresso)] hover:bg-[var(--surface-soft)] rounded-r-xl cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product, selectedVariant, quantity);
                      handleClose();
                    }}
                    className="btn-touch flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--terracotta)] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[var(--terracotta-dark)] transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Agregar al pedido
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={waPrimaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-touch flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--olive)] bg-[#f4f7f2] px-3 text-xs sm:text-sm font-semibold text-[var(--olive)] hover:bg-[var(--olive)] hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    WhatsApp {formatPhoneDisplay(settings.whatsapp_primary)}
                  </a>
                  {waSecondaryUrl && (
                    <a
                      href={waSecondaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-touch inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-semibold text-[var(--cocoa)] hover:border-[var(--olive)] hover:text-[var(--olive)] transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatPhoneDisplay(settings.whatsapp_secondary)}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </dialog>

      {/* Fullscreen tap-to-zoom lightbox */}
      <dialog
        ref={lightboxRef}
        closedby="any"
        aria-label={`Vista ampliada de ${product.name}`}
        className="lightbox-dialog"
        onClose={() => setZoomOpen(false)}
        onClick={handleDialogBackdropClick}
        onKeyDown={(e) => {
          if (product.images.length <= 1) return;
          if (e.key === 'ArrowLeft' && activeSlide > 0) {
            e.preventDefault();
            scrollToSlide(activeSlide - 1);
          } else if (e.key === 'ArrowRight' && activeSlide < product.images.length - 1) {
            e.preventDefault();
            scrollToSlide(activeSlide + 1);
          }
        }}
      >
        {activeImage && (
          <div className="relative flex flex-col">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Cerrar vista ampliada"
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex max-h-[82dvh] items-center justify-center bg-[#181310] p-2 sm:p-4">
              <img
                src={activeImage.url_full}
                alt={activeImage.alt_text || product.name}
                className="max-h-[78dvh] w-auto max-w-full rounded-lg object-contain"
              />

              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide - 1)}
                    disabled={activeSlide === 0}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white disabled:opacity-30 hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide + 1)}
                    disabled={activeSlide >= product.images.length - 1}
                    aria-label="Foto siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white disabled:opacity-30 hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-[#efe5d8]">
              <p className="truncate">{activeImage.alt_text || product.name}</p>
              {product.images.length > 1 && (
                <span className="shrink-0 font-semibold text-white">
                  {activeSlide + 1} / {product.images.length}
                </span>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
