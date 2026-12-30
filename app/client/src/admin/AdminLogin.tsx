import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminUser } from '../lib/types';

interface AdminLoginProps {
  onSuccess: (user: AdminUser) => void;
  onGoToStore: () => void;
}

export default function AdminLogin({ onSuccess, onGoToStore }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.login(username.trim(), password);
      onSuccess(res.user);
    } catch (err) {
      setError((err as Error).message || 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-warm)] bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo-emblem.webp"
            alt="Logo Cocina & Detalle"
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)] object-cover shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-bold text-[var(--espresso)]">Gestión de tienda</h1>
            <p className="text-xs text-[var(--cocoa)]">Cocina &amp; Detalle · Catálogo y precios</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="admin-user" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
              Usuario
            </label>
            <input
              id="admin-user"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="field-input"
              placeholder="admin"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="admin-pass"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input pr-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--cocoa)] hover:bg-[var(--surface-soft)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[var(--danger)]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-touch w-full rounded-xl bg-[var(--terracotta)] text-sm font-semibold text-white shadow-sm hover:bg-[var(--terracotta-dark)] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Ingresando...' : 'Ingresar al panel'}
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--border-warm)] pt-4 text-center">
          <button
            type="button"
            onClick={onGoToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cocoa)] hover:text-[var(--terracotta)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver a la tienda
          </button>
        </div>
      </div>
    </div>
  );
}
