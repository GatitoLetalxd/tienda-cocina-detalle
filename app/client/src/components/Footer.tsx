import { MapPin, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import type { StoreSettings } from '../lib/types';
import { formatPhoneDisplay } from '../lib/currency';
import { buildWhatsAppLink } from '../lib/whatsapp';

interface FooterProps {
  settings: StoreSettings;
}

export default function Footer({ settings }: FooterProps) {
  const wa1 = buildWhatsAppLink(
    settings.whatsapp_primary,
    `Hola *${settings.store_name}*, quisiera consultar sobre sus productos.`
  );
  const wa2 = settings.whatsapp_secondary
    ? buildWhatsAppLink(
        settings.whatsapp_secondary,
        `Hola *${settings.store_name}*, quisiera consultar sobre sus productos.`
      )
    : '';

  return (
    <footer className="mt-14 border-t border-[var(--border-warm)] bg-[#f2e9dc]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/brand/logo-emblem.webp"
                alt="Logo Cocina & Detalle"
                width={44}
                height={44}
                loading="lazy"
                decoding="async"
                className="h-11 w-11 rounded-xl border border-[#dfd2c1] bg-[var(--bg-cream)] object-cover shadow-sm"
              />
              <p className="font-[var(--font-display)] text-xl font-bold text-[var(--espresso)]">
                {settings.store_name}
              </p>
            </div>
            <p className="mt-2.5 text-sm text-[var(--cocoa)] leading-relaxed">
              {settings.store_tagline}
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs text-[var(--cocoa)]">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--terracotta)] mt-0.5" aria-hidden="true" />
              <span>{settings.location_label}</span>
            </p>
          </div>

          <div className="space-y-2.5 text-sm text-[var(--cocoa)]">
            <p className="font-semibold text-[var(--espresso)] flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-[var(--olive)]" aria-hidden="true" />
              Entregas y envíos
            </p>
            <p className="text-xs leading-relaxed">{settings.delivery_pm_note}</p>
            <p className="text-xs leading-relaxed">{settings.shipping_province_note}</p>
            <p className="text-xs leading-relaxed">{settings.pickup_note}</p>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-[var(--espresso)]">
              Pedidos por WhatsApp
            </p>
            <div className="flex flex-col gap-2">
              <a
                href={wa1}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--olive)] hover:text-[var(--terracotta)] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {formatPhoneDisplay(settings.whatsapp_primary)} (Principal)
              </a>
              {wa2 && (
                <a
                  href={wa2}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--cocoa)] hover:text-[var(--terracotta)] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {formatPhoneDisplay(settings.whatsapp_secondary)} (Secundario)
                </a>
              )}
            </div>
            <p className="pt-2 flex items-center gap-1.5 text-xs text-[var(--cocoa)]">
              <ShieldCheck className="h-4 w-4 text-[var(--olive)]" aria-hidden="true" />
              Precios expresados en Soles (S/)
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#e1d4c4] pt-5 text-xs text-[var(--cocoa)]">
          <p>© {new Date().getFullYear()} {settings.store_name} · Todos los derechos reservados.</p>
          <a href="/admin" className="text-[var(--cocoa)]/80 hover:text-[var(--terracotta)] underline">
            Administrar tienda
          </a>
        </div>
      </div>
    </footer>
  );
}
