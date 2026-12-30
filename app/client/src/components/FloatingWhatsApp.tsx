import { useEffect, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import type { StoreSettings } from '../lib/types';
import { formatPhoneDisplay } from '../lib/currency';
import { buildWhatsAppLink } from '../lib/whatsapp';

interface FloatingWhatsAppProps {
  settings: StoreSettings;
  liftForMobileBar: boolean;
}

export default function FloatingWhatsApp({
  settings,
  liftForMobileBar,
}: FloatingWhatsAppProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const popover = popoverRef.current;
    if (!popover) return;
    const onToggle = (event: Event) => {
      const nextState = (event as Event & { newState?: string }).newState;
      setExpanded(nextState === 'open');
    };
    popover.addEventListener('toggle', onToggle);
    return () => popover.removeEventListener('toggle', onToggle);
  }, []);

  const primaryMsg = buildWhatsAppLink(
    settings.whatsapp_primary,
    `Hola *${settings.store_name}*, tengo una consulta sobre sus productos.`
  );
  const secondaryMsg = settings.whatsapp_secondary
    ? buildWhatsAppLink(
        settings.whatsapp_secondary,
        `Hola *${settings.store_name}*, tengo una consulta sobre sus productos.`
      )
    : '';

  return (
    <>
      <div
        id="wa-floating-menu"
        ref={popoverRef}
        {...({ popover: 'auto' } as Record<string, string>)}
        role="region"
        aria-label="Números de WhatsApp"
        className={`wa-popover w-[min(300px,calc(100dvw-2rem))] rounded-2xl border border-[var(--border-warm)] bg-white p-4 shadow-[0_18px_44px_rgba(47,36,30,0.2)] ${
          liftForMobileBar ? 'wa-popover-lifted' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-sm text-[var(--espresso)]">¿Tienes una consulta?</p>
            <p className="text-xs text-[var(--cocoa)]">
              Escríbenos directo y te respondemos rápido.
            </p>
          </div>
          <button
            type="button"
            {...({ commandfor: 'wa-floating-menu', command: 'hide-popover' } as Record<
              string,
              string
            >)}
            onClick={() => triggerRef.current?.focus()}
            aria-label="Cerrar menú de WhatsApp"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--cocoa)] hover:bg-[var(--surface-soft)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 space-y-2">
          <a
            href={primaryMsg}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-xl bg-[#1f7a4d] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#19633e] transition-colors no-underline"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-tight">
              <span className="block">{formatPhoneDisplay(settings.whatsapp_primary)}</span>
              <span className="block text-[11px] font-normal text-white/85">Atención principal</span>
            </span>
          </a>

          {secondaryMsg && (
            <a
              href={secondaryMsg}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-[var(--olive)]/35 bg-[#f4f7f2] px-3.5 py-2.5 text-sm font-semibold text-[var(--olive)] hover:bg-[var(--olive)] hover:text-white transition-colors no-underline"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="leading-tight">
                <span className="block">{formatPhoneDisplay(settings.whatsapp_secondary)}</span>
                <span className="block text-[11px] font-normal opacity-85">
                  También atendemos aquí
                </span>
              </span>
            </a>
          )}
        </div>
      </div>

      <button
        ref={triggerRef}
        type="button"
        {...({ commandfor: 'wa-floating-menu', command: 'toggle-popover' } as Record<
          string,
          string
        >)}
        aria-expanded={expanded}
        aria-controls="wa-floating-menu"
        aria-label="Escribir por WhatsApp"
        className={`fixed right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-[0_10px_28px_rgba(31,122,77,0.38)] hover:bg-[#19633e] transition-colors cursor-pointer sm:bottom-5 sm:right-5 sm:w-auto sm:gap-2 sm:px-5 ${
          liftForMobileBar ? 'bottom-20' : 'bottom-4'
        }`}
      >
        <MessageCircle className="h-6 w-6 sm:h-5 sm:w-5" aria-hidden="true" />
        <span className="hidden sm:inline text-sm font-semibold">WhatsApp</span>
      </button>
    </>
  );
}
