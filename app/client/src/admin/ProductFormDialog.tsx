import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { centsToInput, inputToCents, inputToOptionalCents } from '../lib/currency';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';
import type { Category, Product, ProductImage } from '../lib/types';

interface ProductFormDialogProps {
  open: boolean;
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (product: Product) => void;
}

interface EditableVariant {
  localKey: string;
  id?: number;
  label: string;
  sku: string;
  dimensions_label: string;
  priceRetailInput: string;
  stockQty: string;
  is_active: boolean;
}

export default function ProductFormDialog({
  open,
  product,
  categories,
  onClose,
  onSaved,
}: ProductFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const multiUploadRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const lastHydratedKeyRef = useRef<string | null>(null);

  const [currentProduct, setCurrentProduct] = useState<Product | null>(product);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [material, setMaterial] = useState('');
  const [presentation, setPresentation] = useState('');
  const [dimensionsLabel, setDimensionsLabel] = useState('');
  const [sku, setSku] = useState('');
  const [priceRetail, setPriceRetail] = useState('0.00');
  const [priceDozen, setPriceDozen] = useState('');
  const [priceCase, setPriceCase] = useState('');
  const [caseUnits, setCaseUnits] = useState('');
  const [stockQty, setStockQty] = useState('0');
  const [sortOrder, setSortOrder] = useState('0');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<EditableVariant[]>([]);

  const [uploadVariantId, setUploadVariantId] = useState<string>('');
  const [replacingImageId, setReplacingImageId] = useState<number | null>(null);
  const [busyImage, setBusyImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const hydrateFromProduct = (p: Product | null) => {
    setCurrentProduct(p);
    if (!p) {
      setName('');
      setCategoryId(categories[0] ? String(categories[0].id) : '');
      setSubtitle('');
      setDescription('');
      setMaterial('');
      setPresentation('En caja');
      setDimensionsLabel('');
      setSku('');
      setPriceRetail('0.00');
      setPriceDozen('');
      setPriceCase('');
      setCaseUnits('');
      setStockQty('0');
      setSortOrder('0');
      setIsFeatured(false);
      setIsActive(true);
      setVariants([]);
      setUploadVariantId('');
    } else {
      setName(p.name);
      setCategoryId(p.category_id ? String(p.category_id) : '');
      setSubtitle(p.subtitle);
      setDescription(p.description);
      setMaterial(p.material);
      setPresentation(p.presentation);
      setDimensionsLabel(p.dimensions_label);
      setSku(p.sku);
      setPriceRetail(centsToInput(p.price_retail_cents));
      setPriceDozen(centsToInput(p.price_dozen_cents));
      setPriceCase(centsToInput(p.price_case_cents));
      setCaseUnits(p.case_units ? String(p.case_units) : '');
      setStockQty(String(p.stock_qty));
      setSortOrder(String(p.sort_order));
      setIsFeatured(p.is_featured);
      setIsActive(p.is_active);
      setVariants(
        p.variants.map((v) => ({
          localKey: `var-${v.id}`,
          id: v.id,
          label: v.label,
          sku: v.sku,
          dimensions_label: v.dimensions_label,
          priceRetailInput: centsToInput(v.price_retail_cents),
          stockQty: String(v.stock_qty),
          is_active: v.is_active,
        }))
      );
      setUploadVariantId('');
    }
    setFeedback(null);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      const nextKey = `open:${product?.id ?? 'new'}`;
      if (lastHydratedKeyRef.current !== nextKey) {
        hydrateFromProduct(product);
        lastHydratedKeyRef.current = nextKey;
      }
      if (!dialog.open) dialog.showModal();
    } else {
      lastHydratedKeyRef.current = null;
      if (dialog.open) dialog.close();
    }
  }, [open, product]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFeedback({ type: 'err', text: 'El nombre debe tener al menos 2 caracteres.' });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const payload = {
      category_id: categoryId ? Number(categoryId) : null,
      name: name.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      material: material.trim(),
      presentation: presentation.trim(),
      dimensions_label: dimensionsLabel.trim(),
      sku: sku.trim(),
      price_retail_cents: inputToCents(priceRetail),
      price_dozen_cents: inputToOptionalCents(priceDozen),
      price_case_cents: inputToOptionalCents(priceCase),
      case_units: caseUnits.trim() ? Math.max(1, Number(caseUnits) || 1) : null,
      stock_qty: Math.max(0, Number(stockQty) || 0),
      sort_order: Number(sortOrder) || 0,
      is_featured: isFeatured,
      is_active: isActive,
      variants: variants
        .filter((v) => v.label.trim().length > 0)
        .map((v, idx) => ({
          ...(v.id ? { id: v.id } : {}),
          label: v.label.trim(),
          sku: v.sku.trim(),
          dimensions_label: v.dimensions_label.trim(),
          price_retail_cents: inputToCents(v.priceRetailInput),
          stock_qty: Math.max(0, Number(v.stockQty) || 0),
          is_active: v.is_active,
          sort_order: idx,
        })),
    };

    try {
      const res = currentProduct
        ? await api.updateProduct(currentProduct.id, payload)
        : await api.createProduct(payload);
      lastHydratedKeyRef.current = `open:${res.product.id}`;
      hydrateFromProduct(res.product);
      onSaved(res.product);
      setFeedback({
        type: 'ok',
        text: currentProduct
          ? 'Cambios guardados correctamente.'
          : 'Producto creado. Ahora puedes subir sus fotos aquí abajo.',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleMultiUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!currentProduct || !files || files.length === 0) return;

    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    if (uploadVariantId) {
      fd.append('variant_id', uploadVariantId);
    }

    setBusyImage(true);
    setFeedback(null);
    try {
      const res = await api.uploadProductImages(currentProduct.id, fd);
      setCurrentProduct(res.product);
      onSaved(res.product);
      setFeedback({
        type: 'ok',
        text:
          files.length === 1
            ? '1 foto guardada correctamente.'
            : `${files.length} fotos guardadas correctamente.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
      e.target.value = '';
    }
  };

  const handleTriggerReplace = (imageId: number) => {
    setReplacingImageId(imageId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingImageId) return;

    setBusyImage(true);
    setFeedback(null);
    try {
      const res = await api.replaceImage(replacingImageId, file);
      setCurrentProduct(res.product);
      onSaved(res.product);
      setFeedback({ type: 'ok', text: 'Imagen reemplazada correctamente.' });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
      setReplacingImageId(null);
      e.target.value = '';
    }
  };

  const handleSetPrimary = async (imageId: number) => {
    setBusyImage(true);
    try {
      const res = await api.updateImageMeta(imageId, { is_primary: true });
      setCurrentProduct(res.product);
      onSaved(res.product);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
    }
  };

  const handleLinkVariant = async (imageId: number, variantIdVal: string) => {
    setBusyImage(true);
    try {
      const res = await api.updateImageMeta(imageId, {
        variant_id: variantIdVal ? Number(variantIdVal) : null,
      });
      setCurrentProduct(res.product);
      onSaved(res.product);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
    }
  };

  const handleMoveImage = async (images: ProductImage[], index: number, delta: number) => {
    if (!currentProduct) return;
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    setBusyImage(true);
    try {
      const res = await api.reorderImages(
        currentProduct.id,
        reordered.map((i) => i.id)
      );
      setCurrentProduct(res.product);
      onSaved(res.product);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    setBusyImage(true);
    try {
      const res = await api.deleteImage(imageId);
      setCurrentProduct(res.product);
      onSaved(res.product);
      setFeedback({ type: 'ok', text: 'Foto eliminada.' });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusyImage(false);
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        localKey: `new-${Date.now()}-${prev.length}`,
        label: '',
        sku: '',
        dimensions_label: '',
        priceRetailInput: '0.00',
        stockQty: '0',
        is_active: true,
      },
    ]);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="product-form-title"
      className="admin-dialog"
      onClose={onClose}
      onClick={handleDialogBackdropClick}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-warm)] bg-white px-5 py-4">
        <h2 id="product-form-title" className="text-xl font-bold text-[var(--espresso)]">
          {currentProduct ? `Editar: ${currentProduct.name}` : 'Nuevo producto'}
        </h2>
        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close();
            onClose();
          }}
          aria-label="Cerrar editor de producto"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-warm)] hover:bg-[var(--surface-soft)] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-5 space-y-6">
        {feedback && (
          <p
            role="status"
            aria-live="polite"
            className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-[var(--danger)]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="pf-name" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Nombre del producto *
              </label>
              <input
                id="pf-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="pf-category" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Categoría
              </label>
              <select
                id="pf-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="field-select"
              >
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-sku" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Código de referencia
              </label>
              <input
                id="pf-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pf-subtitle" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Subtítulo corto
              </label>
              <input
                id="pf-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pf-desc" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Descripción
              </label>
              <textarea
                id="pf-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="field-textarea"
              />
            </div>

            <div>
              <label htmlFor="pf-pres" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Presentación
              </label>
              <input
                id="pf-pres"
                type="text"
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                placeholder="En caja (6 piezas)"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="pf-mat" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Material
              </label>
              <input
                id="pf-mat"
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="pf-dim" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                Medidas / Capacidad
              </label>
              <input
                id="pf-dim"
                type="text"
                value={dimensionsLabel}
                onChange={(e) => setDimensionsLabel(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-price" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                  Precio (S/)
                </label>
                <input
                  id="pf-price"
                  type="number"
                  step="0.10"
                  min="0"
                  inputMode="decimal"
                  value={priceRetail}
                  onChange={(e) => setPriceRetail(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="pf-stock" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                  Stock
                </label>
                <input
                  id="pf-stock"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="field-input"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 rounded-xl bg-[var(--bg-cream)] px-4 py-3 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--olive)]"
              />
              Visible en tienda
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[var(--terracotta)]"
              />
              Destacado
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--cocoa)]">
              Orden:
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-16 rounded-lg border border-[#d7c9b8] bg-white px-2 py-1 text-sm text-[var(--espresso)]"
              />
            </label>
          </div>

          {/* Wholesale collapsible */}
          <details className="rounded-xl border border-[var(--border-warm)] bg-white p-3.5">
            <summary className="cursor-pointer text-xs font-semibold text-[var(--cocoa)]">
              Precios por docena y caja (opcional)
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="pf-dozen" className="mb-1 block text-xs text-[var(--cocoa)]">
                  Precio por docena (S/)
                </label>
                <input
                  id="pf-dozen"
                  type="number"
                  step="0.10"
                  min="0"
                  value={priceDozen}
                  onChange={(e) => setPriceDozen(e.target.value)}
                  className="field-input"
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label htmlFor="pf-case" className="mb-1 block text-xs text-[var(--cocoa)]">
                  Precio por caja (S/)
                </label>
                <input
                  id="pf-case"
                  type="number"
                  step="0.10"
                  min="0"
                  value={priceCase}
                  onChange={(e) => setPriceCase(e.target.value)}
                  className="field-input"
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label htmlFor="pf-case-units" className="mb-1 block text-xs text-[var(--cocoa)]">
                  Unidades por caja
                </label>
                <input
                  id="pf-case-units"
                  type="number"
                  min="1"
                  value={caseUnits}
                  onChange={(e) => setCaseUnits(e.target.value)}
                  className="field-input"
                  placeholder="Ej. 12"
                />
              </div>
            </div>
          </details>

          {/* Variants */}
          <div className="rounded-xl border border-[var(--border-warm)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--espresso)] font-[var(--font-sans)]">
                  Opciones (medidas o diseños)
                </h3>
                <p className="text-xs text-[var(--cocoa)]">
                  Opcional. Úsalo para agrupar medidas de asaderas o diseños de chops y tazas.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--terracotta)]/40 bg-[#faf1ec] px-3 min-h-[38px] text-xs font-semibold text-[var(--terracotta-dark)] hover:bg-[var(--terracotta)] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
            </div>

            {variants.length > 0 && (
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div
                    key={v.localKey}
                    className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--bg-cream)] p-2.5 sm:grid-cols-12 sm:items-center"
                  >
                    <input
                      type="text"
                      value={v.label}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                        )
                      }
                      placeholder="Nombre (ej. 40 × 30 × 7 cm)"
                      className="col-span-2 sm:col-span-4 rounded-lg border border-[#d7c9b8] bg-white px-2.5 min-h-[40px] text-sm"
                    />
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row))
                        )
                      }
                      placeholder="Código"
                      className="sm:col-span-2 rounded-lg border border-[#d7c9b8] bg-white px-2.5 min-h-[40px] text-sm"
                    />
                    <input
                      type="number"
                      step="0.10"
                      min="0"
                      value={v.priceRetailInput}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, priceRetailInput: e.target.value } : row
                          )
                        )
                      }
                      placeholder="S/"
                      className="sm:col-span-2 rounded-lg border border-[#d7c9b8] bg-white px-2.5 min-h-[40px] text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      value={v.stockQty}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, stockQty: e.target.value } : row))
                        )
                      }
                      placeholder="Stock"
                      className="sm:col-span-2 rounded-lg border border-[#d7c9b8] bg-white px-2.5 min-h-[40px] text-sm"
                    />
                    <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-2">
                      <label className="text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={v.is_active}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, is_active: e.target.checked } : row
                              )
                            )
                          }
                          className="accent-[var(--olive)]"
                        />
                        Visible
                      </label>
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Quitar opción ${v.label || idx + 1}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--cocoa)] hover:bg-red-50 hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close();
                onClose();
              }}
              className="btn-touch rounded-xl border border-[var(--border-warm)] px-4 text-sm font-medium text-[var(--cocoa)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-touch rounded-xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white hover:bg-[var(--terracotta-dark)] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Guardando...' : currentProduct ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>

        {/* Full Image Gallery Manager */}
        <div className="border-t border-[var(--border-warm)] pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[var(--espresso)] font-[var(--font-sans)]">
                Galería de fotos ({currentProduct?.images.length ?? 0})
              </h3>
              <p className="text-xs text-[var(--cocoa)]">
                Sube varias fotos, cambia una que ya esté subida, elige la portada, ordena o asígnala a una opción.
              </p>
            </div>

            {currentProduct && (
              <div className="flex flex-wrap items-center gap-2">
                {currentProduct.variants.length > 0 && (
                  <select
                    value={uploadVariantId}
                    onChange={(e) => setUploadVariantId(e.target.value)}
                    aria-label="Asignar nuevas fotos a una opción"
                    className="min-h-[42px] rounded-lg border border-[#d7c9b8] bg-white px-2.5 text-xs text-[var(--espresso)]"
                  >
                    <option value="">Foto general del producto</option>
                    {currentProduct.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  ref={multiUploadRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleMultiUpload}
                  className="hidden"
                />
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReplaceFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={busyImage}
                  onClick={() => multiUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--olive)] px-3.5 min-h-[42px] text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {busyImage ? 'Procesando...' : 'Agregar fotos'}
                </button>
              </div>
            )}
          </div>

          {!currentProduct ? (
            <p className="rounded-xl bg-[var(--surface-soft)]/60 p-4 text-xs text-[var(--cocoa)]">
              Primero haz clic en <strong>Crear producto</strong> para habilitar la subida de imágenes.
            </p>
          ) : currentProduct.images.length === 0 ? (
            <p className="rounded-xl bg-[var(--surface-soft)]/60 p-4 text-xs text-[var(--cocoa)]">
              Este producto aún no tiene fotos. Usa el botón <strong>Agregar fotos</strong>.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {currentProduct.images.map((img, idx) => (
                <div
                  key={img.id}
                  className={`rounded-xl border p-2.5 bg-[var(--bg-cream)]/60 flex flex-col gap-2 ${
                    img.is_primary ? 'border-[var(--terracotta)] ring-1 ring-[var(--terracotta)]/25' : 'border-[var(--border-warm)]'
                  }`}
                >
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-white border border-[var(--border-warm)]">
                    <img
                      src={`${img.url_thumb}?v=${encodeURIComponent(img.file_thumb)}`}
                      alt={img.alt_text}
                      className="h-full w-full object-contain"
                    />
                    {img.is_primary && (
                      <span className="absolute left-2 top-2 rounded-full bg-[var(--terracotta)] px-2 py-0.5 text-[10px] font-bold text-white">
                        Portada
                      </span>
                    )}
                  </div>

                  {currentProduct.variants.length > 0 && (
                    <select
                      value={img.variant_id ?? ''}
                      onChange={(e) => handleLinkVariant(img.id, e.target.value)}
                      disabled={busyImage}
                      aria-label={`Opción para foto ${idx + 1}`}
                      className="w-full rounded-lg border border-[#d7c9b8] bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="">Foto general del producto</option>
                      {currentProduct.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyImage || idx === 0}
                        onClick={() => handleMoveImage(currentProduct.images, idx, -1)}
                        aria-label="Mover foto antes"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyImage || idx === currentProduct.images.length - 1}
                        onClick={() => handleMoveImage(currentProduct.images, idx, 1)}
                        aria-label="Mover foto después"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      {!img.is_primary && (
                        <button
                          type="button"
                          disabled={busyImage}
                          onClick={() => handleSetPrimary(img.id)}
                          title="Usar como portada"
                          aria-label="Usar como portada"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--cocoa)] hover:text-[var(--terracotta)] cursor-pointer"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyImage}
                        onClick={() => handleTriggerReplace(img.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] bg-white px-2 h-8 text-[11px] font-medium text-[var(--espresso)] hover:border-[var(--olive)] cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Cambiar
                      </button>
                      <button
                        type="button"
                        disabled={busyImage}
                        onClick={() => handleDeleteImage(img.id)}
                        aria-label="Eliminar foto"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-[var(--danger)] hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
