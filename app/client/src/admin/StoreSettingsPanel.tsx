import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Save } from 'lucide-react';
import { api } from '../lib/api';
import type { StoreSettings } from '../lib/types';

interface StoreSettingsPanelProps {
  settings: StoreSettings;
  onUpdated: (settings: StoreSettings) => void;
}

export default function StoreSettingsPanel({ settings, onUpdated }: StoreSettingsPanelProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [passNotice, setPassNotice] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const res = await api.updateAdminSettings(form);
      setForm(res.settings);
      onUpdated(res.settings);
      setNotice('Configuración guardada correctamente.');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPassNotice('');
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPassNotice('Contraseña actualizada correctamente.');
    } catch (err) {
      setPassNotice((err as Error).message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSave}
        className="lg:col-span-2 rounded-2xl border border-[var(--border-warm)] bg-white p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-xl font-bold text-[var(--espresso)]">Datos de la tienda</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-name" className="mb-1 block text-xs font-semibold">
              Nombre comercial
            </label>
            <input
              id="st-name"
              type="text"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="st-loc" className="mb-1 block text-xs font-semibold">
              Ubicación / Cobertura
            </label>
            <input
              id="st-loc"
              type="text"
              value={form.location_label}
              onChange={(e) => setForm({ ...form, location_label: e.target.value })}
              className="field-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="st-tag" className="mb-1 block text-xs font-semibold">
            Frase principal de la tienda
          </label>
          <input
            id="st-tag"
            type="text"
            value={form.store_tagline}
            onChange={(e) => setForm({ ...form, store_tagline: e.target.value })}
            className="field-input"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-wa1" className="mb-1 block text-xs font-semibold">
              WhatsApp principal (con 51 adelante)
            </label>
            <input
              id="st-wa1"
              type="tel"
              inputMode="tel"
              value={form.whatsapp_primary}
              onChange={(e) => setForm({ ...form, whatsapp_primary: e.target.value })}
              className="field-input"
              placeholder="51970467744"
            />
          </div>
          <div>
            <label htmlFor="st-wa2" className="mb-1 block text-xs font-semibold">
              WhatsApp secundario (opcional)
            </label>
            <input
              id="st-wa2"
              type="tel"
              inputMode="tel"
              value={form.whatsapp_secondary}
              onChange={(e) => setForm({ ...form, whatsapp_secondary: e.target.value })}
              className="field-input"
              placeholder="51983126035"
            />
          </div>
        </div>

        <div>
          <label htmlFor="st-pm" className="mb-1 block text-xs font-semibold">
            Nota de delivery Puerto Maldonado
          </label>
          <textarea
            id="st-pm"
            value={form.delivery_pm_note}
            onChange={(e) => setForm({ ...form, delivery_pm_note: e.target.value })}
            className="field-textarea"
          />
        </div>

        <div>
          <label htmlFor="st-prov" className="mb-1 block text-xs font-semibold">
            Nota de envíos a provincias
          </label>
          <textarea
            id="st-prov"
            value={form.shipping_province_note}
            onChange={(e) => setForm({ ...form, shipping_province_note: e.target.value })}
            className="field-textarea"
          />
        </div>

        <div>
          <label htmlFor="st-pickup" className="mb-1 block text-xs font-semibold">
            Nota de recojo en Puerto Maldonado
          </label>
          <textarea
            id="st-pickup"
            value={form.pickup_note}
            onChange={(e) => setForm({ ...form, pickup_note: e.target.value })}
            className="field-textarea"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-cream)] p-3.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={form.show_wholesale_prices === '1'}
            onChange={(e) =>
              setForm({ ...form, show_wholesale_prices: e.target.checked ? '1' : '0' })
            }
            className="mt-1 h-4 w-4 accent-[var(--olive)]"
          />
          <span>
            <strong className="block text-[var(--espresso)]">
              Mostrar precios por docena y caja en la tienda
            </strong>
            <span className="text-xs text-[var(--cocoa)]">
              Desactivado por defecto para mostrar solo precios al por menor.
            </span>
          </span>
        </label>

        {notice && (
          <p role="status" className="text-sm font-medium text-[var(--olive)]">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn-touch inline-flex items-center gap-2 rounded-xl bg-[var(--terracotta)] px-5 text-sm font-semibold text-white hover:bg-[var(--terracotta-dark)] cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Guardando...' : 'Guardar configuración'}
        </button>
      </form>

      <form
        onSubmit={handlePassword}
        className="rounded-2xl border border-[var(--border-warm)] bg-white p-5 space-y-4 h-fit"
      >
        <h2 className="text-lg font-bold text-[var(--espresso)] flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--terracotta)]" />
          Cambiar contraseña
        </h2>

        <div>
          <label htmlFor="pw-curr" className="mb-1 block text-xs font-semibold">
            Contraseña actual
          </label>
          <input
            id="pw-curr"
            type={showPass ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="field-input"
          />
        </div>

        <div>
          <label htmlFor="pw-new" className="mb-1 block text-xs font-semibold">
            Nueva contraseña (mín. 8 caracteres)
          </label>
          <div className="relative">
            <input
              id="pw-new"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="field-input pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-pressed={showPass}
              aria-label={showPass ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--cocoa)] cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {passNotice && (
          <p role="status" className="text-xs font-medium text-[var(--olive)]">
            {passNotice}
          </p>
        )}

        <button
          type="submit"
          className="btn-touch w-full rounded-xl bg-[var(--espresso)] text-sm font-semibold text-white hover:bg-[#41322a] cursor-pointer"
        >
          Actualizar contraseña
        </button>
      </form>
    </div>
  );
}
