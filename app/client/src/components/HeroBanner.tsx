import { ArrowDown, MapPin, Sparkles } from 'lucide-react';

interface HeroBannerProps {
  tagline: string;
  productCount: number;
}

export default function HeroBanner({ tagline, productCount }: HeroBannerProps) {
  return (
    <section className="border-b border-[var(--border-warm)] bg-gradient-to-b from-[#f4ebde]/85 via-[#faf6f0]/70 to-transparent">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Editorial copy & CTAs */}
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--olive)]/12 px-3 py-1 text-xs font-semibold text-[var(--olive)]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Puerto Maldonado · Envíos a todo el Perú
            </span>

            <h1 className="hero-title mt-3 font-bold text-[var(--espresso)]">
              Cosas bonitas y útiles para tu cocina
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[var(--cocoa)] leading-relaxed">
              {tagline}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[var(--cocoa)]">
              Revisa los {productCount} productos disponibles y coordina tu pedido por WhatsApp.
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href="#catalogo"
                className="btn-touch inline-flex items-center gap-2 rounded-xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--terracotta-dark)] transition-colors no-underline"
              >
                Ver productos
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#ejemplos-uso"
                className="btn-touch inline-flex items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-white px-4 text-sm font-semibold text-[var(--espresso)] hover:border-[var(--terracotta)] transition-colors no-underline"
              >
                <Sparkles className="h-4 w-4 text-[var(--olive)]" aria-hidden="true" />
                Cómo quedan en casa
              </a>
            </div>
          </div>

          {/* Framed semantic LCP hero image via <picture> */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-[var(--border-warm)] bg-[var(--surface-soft)] shadow-[0_18px_46px_rgba(47,36,30,0.12)]">
              <picture>
                <source media="(max-width: 767px)" srcSet="/brand/hero-mobile.webp" type="image/webp" />
                <img
                  src="/brand/hero-desktop.webp"
                  alt="Mesa de roble soleada con taza y platito de vidrio con café caliente, jarra decantadora de 1 litro con limón, bowl tallado con frutas y florero Aurora con ramas de olivo"
                  width={1440}
                  height={810}
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-[16/9] w-full object-cover"
                />
              </picture>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
