import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api';
import { loadCart, makeCartKey, saveCart } from '../lib/cart';
import type {
  CartItem,
  Category,
  Product,
  ProductVariant,
  StoreSettings,
} from '../lib/types';
import Header from '../components/Header';
import HeroBanner from '../components/HeroBanner';
import LifestyleCarousel from '../components/LifestyleCarousel';
import CategoryBar from '../components/CategoryBar';
import ProductCard from '../components/ProductCard';
import ProductDetailDialog from '../components/ProductDetailDialog';
import CartDrawerDialog from '../components/CartDrawerDialog';
import HowToBuySection from '../components/HowToBuySection';
import ShippingTrustBanner from '../components/ShippingTrustBanner';
import FloatingWhatsApp from '../components/FloatingWhatsApp';
import Footer from '../components/Footer';

const FALLBACK_SETTINGS: StoreSettings = {
  store_name: 'Cocina & Detalle',
  store_tagline: 'Tazas, vasos, chops y asaderas para tu cocina. Delivery en Puerto Maldonado y envíos a todo el Perú.',
  whatsapp_primary: '51970467744',
  whatsapp_secondary: '51983126035',
  location_label: 'Puerto Maldonado, Madre de Dios · Envíos a todo el Perú',
  delivery_pm_note: 'Entregamos por delivery en Puerto Maldonado previa coordinación por WhatsApp.',
  shipping_province_note: 'Enviamos a provincias por Shalom, Olva Courier, Marvisur o la agencia que prefieras.',
  pickup_note: 'También puedes recoger tu pedido en un punto acordado en Puerto Maldonado.',
  show_wholesale_prices: '0',
};

export default function StorefrontPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'name_asc' | 'price_asc'>('featured');

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [toast, setToast] = useState('');

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getCatalog()
      .then((data) => {
        if (cancelled) return;
        setCategories(data.categories);
        setProducts(data.products);
        setSettings(data.settings);
        // Reconcile persisted localStorage cart against live catalog prices & active products
        setCart((prev) => {
          if (prev.length === 0) return prev;
          const byId = new Map(data.products.map((p) => [p.id, p]));
          const next: CartItem[] = [];
          for (const item of prev) {
            const prod = byId.get(item.productId);
            if (!prod) continue;
            const variant = item.variantId
              ? prod.variants.find((v) => v.id === item.variantId) ?? null
              : null;
            if (item.variantId && !variant) continue;
            const variantImg = variant
              ? prod.images.find((i) => i.variant_id === variant.id)
              : undefined;
            const primaryImg = variantImg ?? prod.images.find((i) => i.is_primary) ?? prod.images[0];
            next.push({
              ...item,
              productName: prod.name,
              productSlug: prod.slug,
              variantLabel: variant?.label ?? null,
              sku: variant?.sku || prod.sku,
              presentation: prod.presentation,
              unitPriceCents: variant
                ? variant.price_retail_cents || prod.price_retail_cents
                : prod.price_retail_cents,
              thumbUrl: primaryImg?.url_thumb ?? item.thumbUrl,
            });
          }
          return next;
        });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || 'No se pudo cargar el catálogo.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category_slug !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        p.name,
        p.subtitle,
        p.description,
        p.sku,
        p.material,
        p.category_name ?? '',
        ...p.variants.map((v) => v.label),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === 'name_asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => {
        const pa = a.price_retail_cents || Number.MAX_SAFE_INTEGER;
        const pb = b.price_retail_cents || Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const addToCart = (product: Product, variant: ProductVariant | null, quantity: number) => {
    const key = makeCartKey(product.id, variant?.id ?? null);
    const variantImg = variant
      ? product.images.find((i) => i.variant_id === variant.id)
      : undefined;
    const primaryImg = variantImg ?? product.images.find((i) => i.is_primary) ?? product.images[0];
    const unitPriceCents = variant
      ? variant.price_retail_cents || product.price_retail_cents
      : product.price_retail_cents;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(999, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          variantId: variant?.id ?? null,
          variantLabel: variant?.label ?? null,
          sku: variant?.sku || product.sku,
          presentation: product.presentation,
          unitPriceCents,
          quantity,
          thumbUrl: primaryImg?.url_thumb ?? '',
        },
      ];
    });
    setToast(`Agregado: ${product.name}${variant ? ` (${variant.label})` : ''}`);
  };

  const updateCartQty = (key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: qty } : i)));
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const categoryThumbs = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of products) {
      if (p.category_slug && !map[p.category_slug]) {
        const primary = p.images.find((i) => i.is_primary) ?? p.images[0];
        if (primary?.url_thumb) {
          map[p.category_slug] = primary.url_thumb;
        }
      }
    }
    return map;
  }, [products]);

  const handleSelectCategoryFromCarousel = (categorySlug: string) => {
    setSelectedCategory(categorySlug);
    setSearchQuery('');
    const el = document.getElementById('catalogo');
    el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const handleOpenProductSlugFromCarousel = (slug: string) => {
    const match = products.find((p) => p.slug === slug);
    if (match) {
      setActiveProduct(match);
    } else {
      handleSelectCategoryFromCarousel('all');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        storeName={settings.store_name}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        <HeroBanner tagline={settings.store_tagline} productCount={products.length} />

        <LifestyleCarousel onOpenProductSlug={handleOpenProductSlugFromCarousel} />

        <div id="catalogo" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 scroll-mt-20">
          <div className="mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--olive)]">
              Lo que tenemos hoy
            </span>
            <h2 className="section-title mt-1 font-bold text-[var(--espresso)]">
              Productos disponibles
            </h2>
          </div>

          {/* Filters + Sort */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CategoryBar
              categories={categories}
              categoryThumbs={categoryThumbs}
              selectedSlug={selectedCategory}
              onSelect={setSelectedCategory}
              totalProducts={products.length}
            />

            <div className="shrink-0 flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-semibold text-[var(--cocoa)]">
                Ordenar:
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[42px] rounded-full border border-[var(--border-warm)] bg-white px-3.5 text-[16px] text-[var(--espresso)] focus:border-[var(--terracotta)] focus:outline-none"
              >
                <option value="featured">Destacados</option>
                <option value="name_asc">Nombre (A–Z)</option>
                <option value="price_asc">Menor precio</option>
              </select>
            </div>
          </div>

          {/* Product grid */}
          {loading ? (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white animate-pulse"
                >
                  <div className="aspect-square bg-[var(--surface-soft)]" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-[var(--surface-soft)]" />
                    <div className="h-4 w-5/6 rounded bg-[var(--surface-soft)]" />
                    <div className="h-4 w-1/2 rounded bg-[var(--surface-soft)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-[var(--danger)]">
              {error}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-[var(--border-warm)] bg-white p-10 text-center">
              <p className="text-base font-semibold text-[var(--espresso)]">
                No encontramos productos para esa búsqueda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="btn-touch mt-4 rounded-xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white hover:bg-[var(--terracotta-dark)] cursor-pointer"
              >
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  showWholesale={settings.show_wholesale_prices === '1'}
                  onOpen={setActiveProduct}
                  onQuickAdd={(p) => addToCart(p, null, 1)}
                />
              ))}
            </div>
          )}
        </div>

        <HowToBuySection />

        <ShippingTrustBanner settings={settings} />
      </main>

      <Footer settings={settings} />

      <FloatingWhatsApp
        settings={settings}
        liftForMobileBar={cartCount > 0 && !cartOpen && !activeProduct}
      />

      {/* Mobile sticky floating cart button when items exist */}
      {cartCount > 0 && !cartOpen && !activeProduct && (
        <div className="fixed bottom-4 left-4 right-4 z-20 flex justify-center sm:hidden pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto btn-touch inline-flex w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[var(--espresso)] px-5 text-sm font-semibold text-white shadow-xl"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Ver pedido ({cartCount}) · WhatsApp
            <MessageCircle className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Toast positioned clear of mobile sticky cart bar and floating WhatsApp button */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-36 left-4 right-4 z-40 mx-auto w-fit max-w-[calc(100dvw-2rem)] rounded-full bg-[var(--espresso)] px-4 py-2 text-center text-xs font-medium text-white shadow-lg sm:bottom-6"
        >
          {toast}
        </div>
      )}

      <ProductDetailDialog
        product={activeProduct}
        settings={settings}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addToCart}
      />

      <CartDrawerDialog
        open={cartOpen}
        items={cart}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
        onClear={() => setCart([])}
      />
    </div>
  );
}
