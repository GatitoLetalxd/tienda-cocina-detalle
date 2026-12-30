import { useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { centsToInput, inputToCents } from '../lib/currency';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';
import type { Category, Product } from '../lib/types';
import ProductFormDialog from './ProductFormDialog';

interface ProductManagerProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  onProductUpsert: (p: Product) => void;
}

export default function ProductManager({
  products,
  categories,
  onRefresh,
  onProductUpsert,
}: ProductManagerProps) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [onlyMissingPrice, setOnlyMissingPrice] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draftPrices, setDraftPrices] = useState<Record<number, string>>({});
  const [draftStocks, setDraftStocks] = useState<Record<number, string>>({});
  const [statusMsg, setStatusMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);

  const isMissingPrice = (p: Product): boolean => {
    if (p.variants.length > 0) {
      return p.variants.some((v) => v.is_active && (v.price_retail_cents || p.price_retail_cents) <= 0);
    }
    return p.price_retail_cents <= 0;
  };

  const visibleCount = useMemo(() => products.filter((p) => p.is_active).length, [products]);
  const missingPriceCount = useMemo(() => products.filter(isMissingPrice).length, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && String(p.category_id ?? '') !== catFilter) return false;
      if (onlyMissingPrice && !isMissingPrice(p)) return false;
      if (!q) return true;
      return `${p.name} ${p.sku} ${p.category_name ?? ''}`.toLowerCase().includes(q);
    });
  }, [products, query, catFilter, onlyMissingPrice]);

  const photoCountLabel = (n: number) => (n === 1 ? '1 foto' : `${n} fotos`);
  const optionCountLabel = (n: number) => (n === 1 ? '1 opción' : `${n} opciones`);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 2400);
  };

  const clearDraftsFor = (productId: number) => {
    setDraftPrices((prev) => {
      if (!(productId in prev)) return prev;
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
    setDraftStocks((prev) => {
      if (!(productId in prev)) return prev;
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  };

  const quickSave = async (product: Product, patch: Record<string, unknown>, label: string) => {
    try {
      const res = await api.quickPatchProduct(product.id, patch);
      clearDraftsFor(product.id);
      onProductUpsert(res.product);
      showNotice(label);
    } catch (err) {
      showNotice((err as Error).message);
    }
  };

  const openConfirmDelete = (product: Product) => {
    setDeleteTarget(product);
    confirmRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteProduct(deleteTarget.id);
      await onRefresh();
      showNotice(`Eliminado: ${deleteTarget.name}`);
    } catch (err) {
      showNotice((err as Error).message);
    } finally {
      confirmRef.current?.close();
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Quick summary & pending-price filter */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-warm)] bg-white px-4 py-3">
          <p className="text-xs font-medium text-[var(--cocoa)]">Total en catálogo</p>
          <p className="mt-0.5 text-2xl font-bold text-[var(--espresso)]">{products.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-warm)] bg-white px-4 py-3">
          <p className="text-xs font-medium text-[var(--cocoa)]">Visibles en tienda</p>
          <p className="mt-0.5 text-2xl font-bold text-[var(--olive)]">{visibleCount}</p>
        </div>
        <button
          type="button"
          onClick={() => setOnlyMissingPrice((v) => !v)}
          aria-pressed={onlyMissingPrice}
          className={`rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
            onlyMissingPrice
              ? 'border-[var(--terracotta)] bg-[#faf1ec] ring-1 ring-[var(--terracotta)]/30'
              : 'border-[var(--border-warm)] bg-white hover:border-[var(--terracotta)]/60'
          }`}
        >
          <p className="text-xs font-medium text-[var(--cocoa)]">
            {onlyMissingPrice ? 'Mostrando solo sin precio (clic para ver todos)' : 'Precios pendientes (clic para filtrar)'}
          </p>
          <p className="mt-0.5 text-2xl font-bold text-[var(--terracotta-dark)]">
            {missingPriceCount}
          </p>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cocoa)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar producto o código..."
              className="field-input pl-9"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            aria-label="Filtrar por categoría"
            className="field-select w-auto min-w-[180px]"
          >
            <option value="all">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="btn-touch inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--terracotta)] px-4 text-sm font-semibold text-white hover:bg-[var(--terracotta-dark)] cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo producto
        </button>
      </div>

      {statusMsg && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800"
        >
          {statusMsg}
        </p>
      )}

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filtered.map((p) => {
          const thumb = p.images.find((i) => i.is_primary) ?? p.images[0];
          const priceVal = draftPrices[p.id] ?? centsToInput(p.price_retail_cents);
          const stockVal = draftStocks[p.id] ?? String(p.stock_qty);
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 space-y-3"
            >
              <div className="flex gap-3">
                <img
                  src={thumb?.url_thumb || ''}
                  alt={p.name}
                  className="h-16 w-16 shrink-0 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-soft)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[var(--espresso)] line-clamp-2">{p.name}</p>
                  <p className="text-xs text-[var(--cocoa)]">
                    {p.category_name ?? 'Sin categoría'} · {photoCountLabel(p.images.length)}
                    {p.variants.length > 0 ? ` · ${optionCountLabel(p.variants.length)}` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-semibold text-[var(--cocoa)]">
                  Precio (S/)
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={priceVal}
                    onChange={(e) => setDraftPrices((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    onBlur={() => {
                      const nextCents = inputToCents(priceVal);
                      if (nextCents !== p.price_retail_cents) {
                        void quickSave(p, { price_retail_cents: nextCents }, 'Precio actualizado');
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-[#d7c9b8] px-2.5 min-h-[44px] text-[16px] text-[var(--espresso)]"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[var(--cocoa)]">
                  Stock
                  <input
                    type="number"
                    min="0"
                    value={stockVal}
                    onChange={(e) => setDraftStocks((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    onBlur={() => {
                      const nextStock = Math.max(0, Number(stockVal) || 0);
                      if (nextStock !== p.stock_qty) {
                        void quickSave(p, { stock_qty: nextStock }, 'Stock actualizado');
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-[#d7c9b8] px-2.5 min-h-[44px] text-[16px] text-[var(--espresso)]"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void quickSave(
                        p,
                        { is_active: !p.is_active },
                        p.is_active ? 'Producto ocultado' : 'Producto visible'
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 h-9 text-xs font-medium cursor-pointer ${
                      p.is_active ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {p.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {p.is_active ? 'Visible' : 'Oculto'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void quickSave(p, { is_featured: !p.is_featured }, 'Destacado actualizado')
                    }
                    aria-label="Alternar destacado"
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer ${
                      p.is_featured
                        ? 'border-[var(--terracotta)] bg-[#faf1ec] text-[var(--terracotta)]'
                        : 'border-[var(--border-warm)] text-[var(--cocoa)]'
                    }`}
                  >
                    <Star className="h-4 w-4" fill={p.is_featured ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(p);
                      setFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] px-3 h-9 text-xs font-semibold text-[var(--espresso)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => openConfirmDelete(p)}
                    aria-label={`Eliminar ${p.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-cream)] text-xs uppercase text-[var(--cocoa)]">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-3 py-3">Categoría</th>
              <th className="px-3 py-3 w-32">Precio (S/)</th>
              <th className="px-3 py-3 w-24">Stock</th>
              <th className="px-3 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-warm)]">
            {filtered.map((p) => {
              const thumb = p.images.find((i) => i.is_primary) ?? p.images[0];
              const priceVal = draftPrices[p.id] ?? centsToInput(p.price_retail_cents);
              const stockVal = draftStocks[p.id] ?? String(p.stock_qty);
              return (
                <tr key={p.id} className="hover:bg-[var(--bg-cream)]/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={thumb?.url_thumb || ''}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-warm)] bg-[var(--surface-soft)] object-cover"
                      />
                      <div>
                        <p className="font-semibold text-[var(--espresso)]">{p.name}</p>
                        <p className="text-xs text-[var(--cocoa)]">
                          {photoCountLabel(p.images.length)}
                          {p.variants.length > 0 ? ` · ${optionCountLabel(p.variants.length)}` : ''}
                          {p.sku ? ` · ${p.sku}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-[var(--cocoa)]">{p.category_name ?? '—'}</td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      step="0.10"
                      min="0"
                      value={priceVal}
                      aria-label={`Precio de ${p.name}`}
                      onChange={(e) => setDraftPrices((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      onBlur={() => {
                        const nextCents = inputToCents(priceVal);
                        if (nextCents !== p.price_retail_cents) {
                          void quickSave(p, { price_retail_cents: nextCents }, 'Precio actualizado');
                        }
                      }}
                      className="w-24 rounded-lg border border-[#d7c9b8] px-2 py-1.5 text-[16px]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={stockVal}
                      aria-label={`Stock de ${p.name}`}
                      onChange={(e) => setDraftStocks((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      onBlur={() => {
                        const nextStock = Math.max(0, Number(stockVal) || 0);
                        if (nextStock !== p.stock_qty) {
                          void quickSave(p, { stock_qty: nextStock }, 'Stock actualizado');
                        }
                      }}
                      className="w-20 rounded-lg border border-[#d7c9b8] px-2 py-1.5 text-[16px]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void quickSave(
                            p,
                            { is_active: !p.is_active },
                            p.is_active ? 'Producto ocultado' : 'Producto visible'
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          p.is_active
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {p.is_active ? 'Visible' : 'Oculto'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void quickSave(p, { is_featured: !p.is_featured }, 'Destacado actualizado')
                        }
                        aria-label="Alternar destacado"
                        className={`p-1 rounded-full cursor-pointer ${
                          p.is_featured ? 'text-[var(--terracotta)]' : 'text-stone-300 hover:text-stone-500'
                        }`}
                      >
                        <Star className="h-4 w-4" fill={p.is_featured ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(p);
                          setFormOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] px-3 py-1.5 text-xs font-semibold text-[var(--espresso)] hover:border-[var(--terracotta)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar / Fotos
                      </button>
                      <button
                        type="button"
                        onClick={() => openConfirmDelete(p)}
                        aria-label={`Eliminar ${p.name}`}
                        className="p-2 rounded-lg border border-red-200 text-[var(--danger)] hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ProductFormDialog
        open={formOpen}
        product={editing}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          clearDraftsFor(saved.id);
          onProductUpsert(saved);
          setEditing(saved);
        }}
      />

      <dialog
        ref={confirmRef}
        closedby="any"
        aria-labelledby="confirm-del-title"
        className="confirm-dialog"
        onClick={handleDialogBackdropClick}
      >
        <h3 id="confirm-del-title" className="text-lg font-bold text-[var(--espresso)]">
          ¿Eliminar producto?
        </h3>
        <p className="mt-2 text-sm text-[var(--cocoa)]">
          Se eliminará <strong>{deleteTarget?.name}</strong> junto con todas sus opciones y fotos.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => confirmRef.current?.close()}
            className="btn-touch rounded-xl border border-[var(--border-warm)] px-4 text-sm font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            className="btn-touch rounded-xl bg-[var(--danger)] px-4 text-sm font-semibold text-white cursor-pointer"
          >
            Sí, eliminar
          </button>
        </div>
      </dialog>
    </div>
  );
}
