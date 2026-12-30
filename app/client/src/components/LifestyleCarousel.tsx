import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

interface ShowcaseSlide {
  id: string;
  image: string;
  alt: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  categorySlug: string;
  productSlug?: string;
}

const SLIDES: ShowcaseSlide[] = [
  {
    id: 'cafe',
    image: '/brand/showcase-01-cafe.webp',
    alt: 'Taza de vidrio con platito servida con capuchino caliente junto a un croissant sobre mesa de madera',
    badge: 'Desayunos y meriendas',
    title: 'Café recién hecho en casa',
    description:
      'Nuestras tazas de vidrio con platito aguantan bien bebidas calientes y quedan cómodas para el café de la mañana o un lonche.',
    ctaLabel: 'Ver tazas y sets',
    categorySlug: 'tazas-y-sets-de-cafe',
    productSlug: 'set-taza-platito-sumo',
  },
  {
    id: 'horno',
    image: '/brand/showcase-02-horno.webp',
    alt: 'Asadera rectangular de acero inoxidable con asas remachadas recién salida del horno con pollo asado y papas',
    badge: 'Horno y asados',
    title: 'Asaderas firmes para el horno',
    description:
      'Las tenemos en 5 medidas (desde 36×27×7 hasta 60×40×7 cm) y chanchera de 65×50 cm. Vienen con film protector azul que retiras antes del primer uso.',
    ctaLabel: 'Ver asaderas',
    categorySlug: 'bandejas-y-asaderas',
    productSlug: 'asadera-acero-inoxidable-horno',
  },
  {
    id: 'chops',
    image: '/brand/showcase-03-chops.webp',
    alt: 'Dos chops de vidrio grueso con cerveza helada y espuma sobre mesa de madera rústica con luces cálidas',
    badge: 'Brindis y regalos',
    title: 'Chops en caja listos para regalar',
    description:
      'Vidrio grueso con asa firme y 6 diseños estampados en caja con ventana. Buenos para el Día del Padre, cumpleaños o ver el partido.',
    ctaLabel: 'Elegir diseño',
    categorySlug: 'chops-y-jarros',
    productSlug: 'chop-vidrio-estampado-caja-ventana',
  },
  {
    id: 'mesa',
    image: '/brand/showcase-04-mesa.webp',
    alt: 'Mesa familiar iluminada con ensaladera de vidrio, bowls tallados con fruta, jarra de 1 litro con limonada y vasos Cristar con hielo',
    badge: 'Mesa familiar',
    title: 'Para el almuerzo de todos los días',
    description:
      'Bowls tallados para fruta o postre, jarras de 1 litro para la limonada y vasos Cristar resistentes para casa o negocio.',
    ctaLabel: 'Ver bowls y vasos',
    categorySlug: 'bowls-y-ensaladeras',
    productSlug: 'set-bowls-maxim-cascara-7pcs',
  },
  {
    id: 'hogar',
    image: '/brand/showcase-05-hogar.webp',
    alt: 'Florero Aurora de vidrio tallado con ranúnculos blancos junto a frascos herméticos de vidrio llenos de café y hierbas',
    badge: 'Organización y hogar',
    title: 'Florero y frascos que sí se usan',
    description:
      'El florero Aurora sirve con flores frescas o ramas secas, y los frascos herméticos mantienen secos el café, los granos y las hierbas.',
    ctaLabel: 'Ver decoración',
    categorySlug: 'decoracion',
    productSlug: 'florero-aurora-ichimatsu',
  },
];

interface LifestyleCarouselProps {
  onOpenProductSlug: (productSlug: string) => void;
}

const SLIDE_COUNT = SLIDES.length;

function getVisualSlides(track: HTMLElement): HTMLElement[] {
  return Array.from(track.children)
    .filter((el): el is HTMLElement => el instanceof HTMLElement)
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
}

function getNearestDomIndex(track: HTMLElement): number {
  const center = track.getBoundingClientRect().left + track.clientWidth / 2;
  let bestDomIndex = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  Array.from(track.children).forEach((child, idx) => {
    const rect = child.getBoundingClientRect();
    const dist = Math.abs(rect.left + rect.width / 2 - center);
    if (dist < bestDist) {
      bestDist = dist;
      bestDomIndex = idx;
    }
  });
  return bestDomIndex;
}

export default function LifestyleCarousel({
  onOpenProductSlug,
}: LifestyleCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<number>(0);
  const settledRef = useRef<number>(0);
  const pendingTargetRef = useRef<number | null>(null);
  const pendingStartScrollRef = useRef<number | null>(null);
  const queuedStepRef = useRef<number | null>(null);
  const userInteractedRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const scrollFallbackTimerRef = useRef<number | null>(null);
  const unlockRafsRef = useRef<number[]>([]);

  const [activeMarker, setActiveMarker] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const clearUnlockRafs = () => {
    unlockRafsRef.current.forEach((id) => window.cancelAnimationFrame(id));
    unlockRafsRef.current = [];
  };

  // Compensated instant CSS order parking so visual position never jumps or flickers
  const applyParking = useCallback(
    (nextIndex: number | null, lockOverflow: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      const children = track.children;
      const anchorIdx = getNearestDomIndex(track);
      const anchorEl = children[anchorIdx] as HTMLElement | undefined;
      if (!anchorEl) return;

      const beforeLeft = anchorEl.getBoundingClientRect().left;
      const prevSnap = track.style.scrollSnapType;
      const prevOverflow = track.style.overflowX;

      clearUnlockRafs();
      track.style.scrollSnapType = 'none';
      if (lockOverflow) {
        track.style.overflowX = 'hidden';
      }

      if (nextIndex === null) {
        track.style.setProperty('--current', 'initial');
      } else {
        track.style.setProperty('--current', String(nextIndex));
      }

      // Measure after reorder inside the same task and compensate scrollLeft instantaneously
      const afterLeft = anchorEl.getBoundingClientRect().left;
      const delta = afterLeft - beforeLeft;
      if (Math.abs(delta) > 0.5) {
        const prevBehavior = track.style.scrollBehavior;
        track.style.scrollBehavior = 'auto';
        track.scrollLeft += delta;
        track.style.scrollBehavior = prevBehavior;
      }

      track.style.scrollSnapType = prevSnap;

      if (lockOverflow) {
        const r1 = window.requestAnimationFrame(() => {
          const r2 = window.requestAnimationFrame(() => {
            if (trackRef.current) {
              trackRef.current.style.overflowX = prevOverflow;
            }
          });
          unlockRafsRef.current.push(r2);
        });
        unlockRafsRef.current.push(r1);
      }
    },
    []
  );

  const scrollToSlideElement = useCallback(
    (targetEl: HTMLElement, targetDomIdx: number, isUserAction: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      if (isUserAction) userInteractedRef.current = true;

      pendingTargetRef.current = targetDomIdx;
      pendingStartScrollRef.current = track.scrollLeft;
      setActiveMarker(targetDomIdx);

      const trackRect = track.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const delta = targetRect.left + targetRect.width / 2 - (trackRect.left + trackRect.width / 2);
      const isMultiSlideJump = Math.abs(delta) > track.clientWidth * 1.25;

      if (prefersReducedMotion || isMultiSlideJump) {
        const prevBehavior = track.style.scrollBehavior;
        const prevSnap = track.style.scrollSnapType;
        track.style.scrollSnapType = 'none';
        track.style.scrollBehavior = 'auto';
        track.scrollLeft += delta;
        track.style.scrollSnapType = prevSnap;
        track.style.scrollBehavior = prevBehavior;

        if (scrollFallbackTimerRef.current !== null) {
          window.clearTimeout(scrollFallbackTimerRef.current);
        }
        scrollFallbackTimerRef.current = window.setTimeout(() => {
          scrollFallbackTimerRef.current = null;
          handleSettle();
        }, 40);
      } else {
        track.scrollBy({ left: delta, behavior: 'smooth' });
      }
    },
    [prefersReducedMotion]
  );

  const stepByDirection = useCallback(
    (direction: -1 | 1, isUserAction: boolean) => {
      const track = trackRef.current;
      if (!track) return;

      // If slides are temporarily un-parked in DOM order during a marker trip, queue the click
      const currentProp = track.style.getPropertyValue('--current');
      if (currentProp === 'initial') {
        queuedStepRef.current = direction;
        return;
      }

      const visual = getVisualSlides(track);
      const baseIdx =
        pendingTargetRef.current !== null ? pendingTargetRef.current : getNearestDomIndex(track);
      const baseEl = track.children[baseIdx] as HTMLElement | undefined;
      const visualPos = baseEl ? visual.indexOf(baseEl) : 0;
      const nextVisualPos = (visualPos + direction + visual.length) % visual.length;
      const nextEl = visual[nextVisualPos];
      if (!nextEl) return;

      const nextDomIdx = Array.from(track.children).indexOf(nextEl);
      scrollToSlideElement(nextEl, nextDomIdx, isUserAction);
    },
    [scrollToSlideElement]
  );

  const goToMarker = useCallback(
    (targetIdx: number) => {
      const track = trackRef.current;
      if (!track || targetIdx === currentRef.current) return;
      userInteractedRef.current = true;

      // Reset to DOM order without overflow lock so the marker trip follows sequence order
      applyParking(null, false);
      const targetEl = track.children[targetIdx] as HTMLElement | undefined;
      if (!targetEl) return;
      scrollToSlideElement(targetEl, targetIdx, true);
    },
    [applyParking, scrollToSlideElement]
  );

  const handleSettle = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    // Ignore stale settle belonging to an earlier scroll when a new scroll has yet to move
    if (
      pendingTargetRef.current !== null &&
      pendingStartScrollRef.current !== null &&
      Math.abs(track.scrollLeft - pendingStartScrollRef.current) < 1
    ) {
      return;
    }

    const settledIdx = getNearestDomIndex(track);
    const hadQueuedStep = queuedStepRef.current !== null;

    pendingTargetRef.current = null;
    pendingStartScrollRef.current = null;
    currentRef.current = settledIdx;
    setActiveMarker(settledIdx);

    // Park end slides without overflow lock if a queued prev/next click needs to fire next
    applyParking(settledIdx, !hadQueuedStep);

    if (userInteractedRef.current && settledIdx !== settledRef.current) {
      settledRef.current = settledIdx;
      const slide = SLIDES[settledIdx];
      setStatusText(`Diapositiva ${settledIdx + 1} de ${SLIDE_COUNT}: ${slide.title}`);
    } else {
      settledRef.current = settledIdx;
    }

    if (hadQueuedStep) {
      const queued = queuedStepRef.current as -1 | 1;
      queuedStepRef.current = null;
      stepByDirection(queued, true);
    }
  }, [applyParking, stepByDirection]);

  // Initial setup + scroll / scrollend listeners
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    if (!CSS.supports('order: sibling-count()')) {
      track.style.setProperty('--children-count', String(track.children.length));
    }
    track.style.setProperty('--current', '0');

    // Immediately align Slide 0 into view because parking :last-child at order: -1 shifts it left
    const slideZero = track.children[0] as HTMLElement | undefined;
    if (slideZero) {
      const prevSnap = track.style.scrollSnapType;
      const prevBehavior = track.style.scrollBehavior;
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
      const trackRect = track.getBoundingClientRect();
      const zeroRect = slideZero.getBoundingClientRect();
      track.scrollLeft += zeroRect.left + zeroRect.width / 2 - (trackRect.left + trackRect.width / 2);
      track.style.scrollSnapType = prevSnap;
      track.style.scrollBehavior = prevBehavior;
    }

    const supportsScrollEnd = 'onscrollend' in window;

    const onScroll = () => {
      if (pendingTargetRef.current === null && rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(() => {
          rafIdRef.current = null;
          if (trackRef.current) {
            const nearest = getNearestDomIndex(trackRef.current);
            setActiveMarker((prev) => (prev === nearest ? prev : nearest));
          }
        });
      }

      if (!supportsScrollEnd) {
        if (scrollFallbackTimerRef.current !== null) {
          window.clearTimeout(scrollFallbackTimerRef.current);
        }
        scrollFallbackTimerRef.current = window.setTimeout(() => {
          scrollFallbackTimerRef.current = null;
          handleSettle();
        }, 120);
      }
    };

    const onScrollEnd = () => {
      handleSettle();
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', onScrollEnd);
    }

    return () => {
      track.removeEventListener('scroll', onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', onScrollEnd);
      }
      if (rafIdRef.current !== null) window.cancelAnimationFrame(rafIdRef.current);
      if (scrollFallbackTimerRef.current !== null) {
        window.clearTimeout(scrollFallbackTimerRef.current);
      }
      clearUnlockRafs();
    };
  }, [handleSettle]);

  return (
    <section
      id="ejemplos-uso"
      aria-roledescription="carousel"
      aria-label="Ejemplos de uso de nuestros productos"
      className="mx-auto max-w-7xl px-4 pt-8 pb-2 sm:px-6 sm:pt-10"
    >
      <div className="mb-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--olive)]">
          En uso diario
        </span>
        <h2 className="section-title mt-1 font-bold text-[var(--espresso)]">
          Cómo quedan en casa
        </h2>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-[var(--border-warm)] bg-white shadow-[0_10px_32px_rgba(47,36,30,0.06)]">
        {/* Controls placed BEFORE track in DOM order per carousel best practices */}
        <div className="pointer-events-none absolute inset-x-3 top-[calc(min(56.25vw,420px)/2)] z-10 -translate-y-1/2 flex items-center justify-between lg:inset-x-4 lg:top-1/2">
          <button
            type="button"
            onClick={() => stepByDirection(-1, true)}
            aria-label="Diapositiva anterior"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-warm)] bg-white/95 text-[var(--espresso)] shadow-md hover:bg-[var(--bg-cream)] cursor-pointer touch-manipulation"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => stepByDirection(1, true)}
            aria-label="Diapositiva siguiente"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-warm)] bg-white/95 text-[var(--espresso)] shadow-md hover:bg-[var(--bg-cream)] cursor-pointer touch-manipulation"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Diapositivas de ejemplos de uso"
          className="showcase-track"
        >
          {SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} de ${SLIDE_COUNT}`}
              className="showcase-slide grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--surface-soft)] lg:col-span-8 lg:aspect-auto lg:min-h-[380px]">
                <img
                  src={slide.image}
                  alt={slide.alt}
                  width={1280}
                  height={720}
                  loading={idx === 0 ? undefined : 'lazy'}
                  fetchPriority={idx === 0 ? undefined : 'low'}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-center bg-[#fcf9f4] p-5 sm:p-7 lg:col-span-4 lg:py-8 lg:pl-8 lg:pr-16">
                <span className="inline-flex w-fit items-center rounded-full bg-[var(--olive)]/12 px-3 py-1 text-xs font-semibold text-[var(--olive)]">
                  {slide.badge}
                </span>
                <h3 className="mt-3 text-xl font-bold leading-snug text-[var(--espresso)] sm:text-2xl">
                  {slide.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--cocoa)]">
                  {slide.description}
                </p>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => slide.productSlug && onOpenProductSlug(slide.productSlug)}
                    className="btn-touch inline-flex items-center gap-2 rounded-xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--terracotta-dark)] transition-colors cursor-pointer"
                  >
                    {slide.ctaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visually hidden polite status announcement updated only on settled slide change */}
      <p className="visually-hidden" role="status" aria-live="polite">
        {statusText}
      </p>

      {/* Direct slide markers */}
      <nav aria-label="Elegir diapositiva de inspiración" className="mt-3 flex justify-center gap-1">
        {SLIDES.map((slide, idx) => {
          const isCurrent = idx === activeMarker;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToMarker(idx)}
              aria-current={isCurrent ? 'true' : undefined}
              aria-label={`Ir a la diapositiva ${idx + 1}: ${slide.title}`}
              className="showcase-marker"
            >
              <span className="showcase-marker-dot" aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    </section>
  );
}
