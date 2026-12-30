import { useRef, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';
import type { Category } from '../lib/types';

interface CategoryManagerProps {
  categories: Category[];
  onChange: (categories: Category[]) => void;
}

export default function CategoryManager({ categories, onChange }: CategoryManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setSortOrder('0');
    setIsActive(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
      };
      const res = editingId
        ? await api.updateCategory(editingId, payload)
        : await api.createCategory(payload);
      onChange(res.categories);
      resetForm();
      setNotice(editingId ? 'Categoría actualizada.' : 'Categoría creada.');
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  const requestDelete = (cat: Category) => {
    setDeleteTarget(cat);
    confirmRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.deleteCategory(deleteTarget.id);
      onChange(res.categories);
      if (editingId === deleteTarget.id) {
        resetForm();
      }
      setNotice(`Eliminada: ${deleteTarget.name}`);
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      confirmRef.current?.close();
      setDeleteTarget(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border-warm)] bg-white p-5 space-y-4 h-fit"
      >
        <h2 className="text-lg font-bold text-[var(--espresso)]">
          {editingId ? 'Editar categoría' : 'Nueva categoría'}
        </h2>

        <div>
          <label htmlFor="cat-name" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
            Nombre *
          </label>
          <input
            id="cat-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field-input"
            placeholder="Ej. Cuchillos y Utensilios"
          />
        </div>

        <div>
          <label htmlFor="cat-desc" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
            Descripción
          </label>
          <textarea
            id="cat-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="field-textarea"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="text-xs font-semibold text-[var(--espresso)]">
            Orden
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-1 block w-24 rounded-lg border border-[#d7c9b8] px-2.5 py-2 text-sm"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[var(--olive)]"
            />
            Activa
          </label>
        </div>

        {notice && (
          <p role="status" className="text-xs font-medium text-[var(--olive)]">
            {notice}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--terracotta)] text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Actualizar' : 'Agregar'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn-touch rounded-xl border border-[var(--border-warm)] px-4 text-sm cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 space-y-2.5">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-white px-4 py-3.5"
          >
            <div>
              <p className="font-semibold text-[var(--espresso)]">
                {cat.name}{' '}
                {!cat.is_active && (
                  <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                    Oculta
                  </span>
                )}
              </p>
              <p className="text-xs text-[var(--cocoa)]">
                {(cat.product_count ?? 0) === 1
                  ? '1 producto'
                  : `${cat.product_count ?? 0} productos`}{' '}
                · Orden: {cat.sort_order}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEditingId(cat.id);
                  setName(cat.name);
                  setDescription(cat.description);
                  setSortOrder(String(cat.sort_order));
                  setIsActive(cat.is_active);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] px-3 h-9 text-xs font-semibold cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
              <button
                type="button"
                onClick={() => requestDelete(cat)}
                aria-label={`Eliminar categoría ${cat.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-[var(--danger)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <dialog
        ref={confirmRef}
        closedby="any"
        aria-labelledby="confirm-cat-del-title"
        className="confirm-dialog"
        onClick={handleDialogBackdropClick}
      >
        <h3 id="confirm-cat-del-title" className="text-lg font-bold text-[var(--espresso)]">
          ¿Eliminar categoría?
        </h3>
        <p className="mt-2 text-sm text-[var(--cocoa)]">
          Se eliminará la categoría <strong>{deleteTarget?.name}</strong>. Los productos que tenía quedarán sin categoría asignada.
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
