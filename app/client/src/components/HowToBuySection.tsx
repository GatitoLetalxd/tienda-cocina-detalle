import { MessageCircle, ShoppingBag, Truck } from 'lucide-react';

const STEPS = [
  {
    number: '1',
    icon: ShoppingBag,
    title: 'Elige tus productos',
    description:
      'Mira las fotos, escoge la medida o el diseño que te guste y agrégalos a tu lista.',
  },
  {
    number: '2',
    icon: MessageCircle,
    title: 'Envía tu pedido por WhatsApp',
    description:
      'Tu lista se arma sola con tu dirección o agencia para que no tengas que escribir todo.',
  },
  {
    number: '3',
    icon: Truck,
    title: 'Coordina el pago y recibe',
    description:
      'Pagas por Yape, Plin, transferencia o efectivo. Entregamos en Puerto Maldonado y enviamos a provincias.',
  },
];

export default function HowToBuySection() {
  return (
    <section
      aria-label="Cómo comprar"
      className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-14"
    >
      <div className="rounded-3xl border border-[var(--border-warm)] bg-[#f7f0e6]/80 p-6 sm:p-8">
        <div className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--olive)]">
            Compra directa
          </span>
          <h2 className="section-title mt-1 font-bold text-[var(--espresso)]">
            Pedir es muy fácil
          </h2>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.number}
                className="flex gap-3.5 rounded-2xl border border-[var(--border-warm)] bg-white p-4 sm:p-5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--terracotta)]/12 text-[var(--terracotta-dark)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--olive)]">
                    Paso {step.number}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-[var(--espresso)] font-[var(--font-sans)]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--cocoa)]">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
