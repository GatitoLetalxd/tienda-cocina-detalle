import { CheckCircle2, MessageCircle, PackageCheck, Truck } from 'lucide-react';
import type { StoreSettings } from '../lib/types';
import { formatPhoneDisplay } from '../lib/currency';
import { buildWhatsAppLink } from '../lib/whatsapp';

interface ShippingTrustBannerProps {
  settings: StoreSettings;
}

export default function ShippingTrustBanner({ settings }: ShippingTrustBannerProps) {
  const waUrl = buildWhatsAppLink(
    settings.whatsapp_primary,
    `Hola *${settings.store_name}*, quisiera consultar sobre el embalaje y envío de un pedido.`
  );

  return (
    <section
      aria-label="Embalaje seguro y envíos a todo el Perú"
      className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-14"
    >
      <div className="overflow-hidden rounded-3xl border border-[var(--border-warm)] bg-white shadow-[0_8px_28px_rgba(47,36,30,0.05)] grid grid-cols-1 lg:grid-cols-12">
        <div className="relative aspect-[16/9] w-full bg-[var(--surface-soft)] lg:col-span-6 lg:aspect-auto lg:min-h-[300px]">
          <img
            src="/brand/banner-embalaje-envio.webp"
            alt="Cristalería y cajas de regalo embaladas con papel panal protector y cordel dentro de una caja lista para envío"
            width={1120}
            height={630}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--terracotta)]/12 px-3 py-1 text-xs font-semibold text-[var(--terracotta-dark)]">
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Embalaje cuidado
          </span>

          <h2 className="section-title mt-3 font-bold text-[var(--espresso)]">
            Llega bien protegido a tu casa o provincia
          </h2>

          <p className="mt-2 text-sm text-[var(--cocoa)] leading-relaxed">
            Empacamos cada pedido pensando en que el vidrio, la cerámica y el acero lleguen sin golpes ni rajaduras.
          </p>

          <ul className="mt-4 space-y-2.5 text-sm text-[var(--espresso)]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--olive)]" aria-hidden="true" />
              <span>Las piezas en caja salen en su empaque original y las sueltas van envueltas en papel protector.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--olive)]" aria-hidden="true" />
              <span>Entregamos en Puerto Maldonado y enviamos a provincias por Shalom, Olva o Marvisur.</span>
            </li>
          </ul>

          <div className="mt-6">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-touch inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--olive)] px-5 text-sm font-semibold text-white hover:bg-[#3f4c39] transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Consultar envío ({formatPhoneDisplay(settings.whatsapp_primary)})
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
