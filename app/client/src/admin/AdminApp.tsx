import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FolderKanban, LogOut, Package, Settings } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminUser, Category, Product, StoreSettings } from '../lib/types';
import AdminLogin from './AdminLogin';
import ProductManager from './ProductManager';
import CategoryManager from './CategoryManager';
import StoreSettingsPanel from './StoreSettingsPanel';

interface AdminAppProps {
  onGoToStore: () => void;
}

type AdminTab = 'products' | 'categories' | 'settings';

export default function AdminApp({ onGoToStore }: AdminAppProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prodRes, catRes, setRes] = await Promise.all([
        api.getAdminProducts(),
        api.getAdminCategories(),
        api.getAdminSettings(),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setSettings(setRes.settings);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (user) {
      void loadAll();
    }
  }, [user, loadAll]);

  const handleLogout = async () => {
    await api.logout().catch(() => undefined);
    setUser(null);
  };

  const handleProductUpsert = (updated: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (exists) {
        return prev.map((p) => (p.id === updated.id ? updated : p));
      }
      return [updated, ...prev];
    });
  };

  if (!authChecked) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-cream)] text-sm text-[var(--cocoa)]">
        Verificando sesión...
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSuccess={setUser} onGoToStore={onGoToStore} />;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-cream)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-warm)] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/brand/logo-emblem.webp"
              alt="Logo Cocina & Detalle"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)] object-cover"
            />
            <div>
              <p className="font-[var(--font-display)] text-lg font-bold text-[var(--espresso)] leading-tight">
                Cocina &amp; Detalle
              </p>
              <p className="text-xs text-[var(--cocoa)]">Gestión de tienda · {user.username}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoToStore}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] px-3 min-h-[40px] text-xs font-semibold text-[var(--espresso)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver tienda
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 min-h-[40px] text-xs font-semibold text-[var(--danger)] hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-2.5 sm:px-6 no-scrollbar">
          {(
            [
              ['products', `Productos (${products.length})`, Package],
              ['categories', `Categorías (${categories.length})`, FolderKanban],
              ['settings', 'Configuración', Settings],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 min-h-[38px] text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--terracotta)] text-white'
                    : 'bg-[var(--surface-soft)] text-[var(--espresso)] hover:bg-[#e7dac9]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loadingData && products.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--cocoa)]">Cargando datos...</p>
        ) : activeTab === 'products' ? (
          <ProductManager
            products={products}
            categories={categories}
            onRefresh={loadAll}
            onProductUpsert={handleProductUpsert}
          />
        ) : activeTab === 'categories' ? (
          <CategoryManager categories={categories} onChange={setCategories} />
        ) : settings ? (
          <StoreSettingsPanel settings={settings} onUpdated={setSettings} />
        ) : null}
      </main>
    </div>
  );
}
