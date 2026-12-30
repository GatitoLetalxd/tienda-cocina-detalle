import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import type {
  CartItem,
  DeliveryMethod,
  OrderCustomerDetails,
  PaymentMethod,
  StoreSettings,
} from '../lib/types';
import { formatPhoneDisplay, formatSoles } from '../lib/currency';
import { buildCartOrderMessage, buildWhatsAppLink } from '../lib/whatsapp';
import { handleDialogBackdropClick } from '../lib/dialogHelpers';

interface CartDrawerDialogProps {
  open: boolean;
  items: CartItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
}

const INITIAL_CUSTOMER: OrderCustomerDetails = {
  customerName: '',
  phone: '',
  deliveryMethod: 'delivery_pm',
  address: '',
  reference: '',
  provinceCity: '',
  agency: 'Shalom',
  agencyOther: '',
  paymentMethod: 'yape_plin',
  notes: '',
};

export default function CartDrawerDialog({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [customer, setCustomer] = useState<OrderCustomerDetails>(INITIAL_CUSTOMER);
  const [formError, setFormError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    setStatusMessage('');
  }, [items]);

  const hasUnpriced = items.some((i) => i.unitPriceCents <= 0);
  const knownTotal = items.reduce(
    (sum, i) => sum + (i.unitPriceCents > 0 ? i.unitPriceCents * i.quantity : 0),
    0
  );

  const validateCustomer = (): string | null => {
    if (items.length === 0) {
      return 'Tu pedido está vacío.';
    }
    if (!customer.customerName.trim()) {
      return 'Ingresa tu nombre para preparar el pedido.';
    }
    if (customer.phone.replace(/\D/g, '').length < 9) {
      return 'Ingresa un número de celular válido (mínimo 9 dígitos).';
    }
    if (customer.deliveryMethod === 'delivery_pm' && !customer.address.trim()) {
      return 'Indica tu dirección en Puerto Maldonado.';
    }
    if (customer.deliveryMethod === 'province' && !customer.provinceCity.trim()) {
      return 'Indica tu ciudad o departamento de envío.';
    }
    if (
      customer.deliveryMethod === 'province' &&
      customer.agency === 'Otra agencia' &&
      !customer.agencyOther.trim()
    ) {
      return 'Especifica el nombre de la agencia de envío.';
    }
    return null;
  };

  const handleSendWhatsApp = (targetPhone: string) => {
    const err = validateCustomer();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    const msg = buildCartOrderMessage(settings.store_name, items, customer);
    const url = buildWhatsAppLink(targetPhone, msg);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = url;
    }
    setStatusMessage('Se abrió WhatsApp con el resumen de tu pedido.');
  };

  const updateField = <K extends keyof OrderCustomerDetails>(
    key: K,
    value: OrderCustomerDetails[K]
  ) => {
    setCustomer((prev) => ({ ...prev, [key]: value }));
    if (formError) setFormError('');
    if (statusMessage) setStatusMessage('');
  };

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="cart-drawer-title"
      className="drawer-dialog"
      onClose={onClose}
      onClick={handleDialogBackdropClick}
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-warm)] px-5 py-4">
          <div>
            <h2 id="cart-drawer-title" className="text-xl font-bold text-[var(--espresso)]">
              Tu pedido
            </h2>
            <p className="text-xs text-[var(--cocoa)]">
              {totalItems === 1 ? '1 producto en tu pedido' : `${totalItems} productos en tu pedido`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              dialogRef.current?.close();
              onClose();
            }}
            aria-label="Cerrar carrito"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-warm)] text-[var(--espresso)] hover:bg-[var(--surface-soft)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-base font-medium text-[var(--espresso)]">
                Todavía no agregas productos.
              </p>
              <p className="mt-1 text-sm text-[var(--cocoa)]">
                Revisa la tienda y agrega lo que te interese para pedir o consultar precios por WhatsApp.
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-3" aria-label="Productos en el pedido">
                {items.map((item) => (
                  <li
                    key={item.key}
                    className="flex gap-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-cream)]/60 p-3"
                  >
                    <img
                      src={item.thumbUrl}
                      alt={item.productName}
                      width={64}
                      height={64}
                      className="h-16 w-16 shrink-0 rounded-lg border border-[var(--border-warm)] bg-white object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--espresso)] line-clamp-2">
                        {item.productName}
                      </p>
                      {item.variantLabel && (
                        <p className="text-xs font-medium text-[var(--olive)]">
                          Opción: {item.variantLabel}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs font-semibold text-[var(--cocoa)]">
                        {item.unitPriceCents > 0
                          ? formatSoles(item.unitPriceCents * item.quantity)
                          : 'Precio a consultar'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-[#d7c9b8] bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                            aria-label={`Quitar una unidad de ${item.productName}`}
                            className="flex h-9 w-9 items-center justify-center text-[var(--espresso)] hover:bg-[var(--surface-soft)] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                            aria-label={`Sumar una unidad de ${item.productName}`}
                            className="flex h-9 w-9 items-center justify-center text-[var(--espresso)] hover:bg-[var(--surface-soft)] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label={`Eliminar ${item.productName} del pedido`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--cocoa)] hover:bg-red-50 hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={onClear}
                  className="text-xs font-medium text-[var(--cocoa)] underline hover:text-[var(--danger)] cursor-pointer"
                >
                  Vaciar pedido
                </button>
                <div className="text-right">
                  {!hasUnpriced && knownTotal > 0 ? (
                    <p className="font-bold text-[var(--espresso)]">
                      Total referencial: {formatSoles(knownTotal)}
                    </p>
                  ) : knownTotal > 0 ? (
                    <p className="font-semibold text-[var(--espresso)]">
                      Subtotal: {formatSoles(knownTotal)} + por cotizar
                    </p>
                  ) : (
                    <p className="font-semibold text-[var(--olive)]">
                      Total por cotizar por WhatsApp
                    </p>
                  )}
                </div>
              </div>

              {/* Order form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendWhatsApp(settings.whatsapp_primary);
                }}
                noValidate
                className="space-y-4 border-t border-[var(--border-warm)] pt-4"
              >
                <h3 className="text-base font-bold text-[var(--espresso)]">
                  Datos para coordinar tu entrega
                </h3>

                <div>
                  <label htmlFor="order-name" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                    Nombre completo *
                  </label>
                  <input
                    id="order-name"
                    name="customer_name"
                    type="text"
                    required
                    autoComplete="name"
                    value={customer.customerName}
                    onChange={(e) => updateField('customerName', e.target.value)}
                    placeholder="Ej. María Quispe"
                    className="field-input"
                  />
                </div>

                <div>
                  <label htmlFor="order-phone" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                    Celular / WhatsApp *
                  </label>
                  <input
                    id="order-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="Ej. 970 123 456"
                    className="field-input"
                  />
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-[var(--espresso)] mb-1">
                    Modalidad de entrega *
                  </legend>
                  {(
                    [
                      ['delivery_pm', 'Delivery en Puerto Maldonado'],
                      ['province', 'Envío a provincia (agencia)'],
                      ['pickup', 'Recojo en Puerto Maldonado'],
                    ] as Array<[DeliveryMethod, string]>
                  ).map(([val, label]) => (
                    <label
                      key={val}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                        customer.deliveryMethod === val
                          ? 'border-[var(--terracotta)] bg-[#faf1ec] font-semibold text-[var(--espresso)]'
                          : 'border-[var(--border-warm)] bg-white text-[var(--cocoa)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value={val}
                        checked={customer.deliveryMethod === val}
                        onChange={() => updateField('deliveryMethod', val)}
                        className="accent-[var(--terracotta)] h-4 w-4"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </fieldset>

                {customer.deliveryMethod === 'delivery_pm' && (
                  <div className="space-y-3 rounded-xl bg-[var(--surface-soft)]/50 p-3">
                    <div>
                      <label htmlFor="order-address" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                        Dirección en Puerto Maldonado *
                      </label>
                      <textarea
                        id="order-address"
                        autoComplete="street-address"
                        required
                        value={customer.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="Jr. / Av. / Calle, número o manzana y lote"
                        className="field-textarea"
                      />
                    </div>
                    <div>
                      <label htmlFor="order-ref" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                        Referencia (opcional)
                      </label>
                      <input
                        id="order-ref"
                        type="text"
                        value={customer.reference}
                        onChange={(e) => updateField('reference', e.target.value)}
                        placeholder="Cerca de plaza, bodega, color de puerta..."
                        className="field-input"
                      />
                    </div>
                  </div>
                )}

                {customer.deliveryMethod === 'province' && (
                  <div className="space-y-3 rounded-xl bg-[var(--surface-soft)]/50 p-3">
                    <div>
                      <label htmlFor="order-city" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                        Ciudad / Departamento *
                      </label>
                      <input
                        id="order-city"
                        type="text"
                        required
                        value={customer.provinceCity}
                        onChange={(e) => updateField('provinceCity', e.target.value)}
                        placeholder="Ej. Cusco, Lima, Juliaca..."
                        className="field-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="order-agency" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                        Agencia de envío
                      </label>
                      <select
                        id="order-agency"
                        value={customer.agency}
                        onChange={(e) =>
                          updateField('agency', e.target.value as OrderCustomerDetails['agency'])
                        }
                        className="field-select"
                      >
                        <option value="Shalom">Shalom</option>
                        <option value="Olva Courier">Olva Courier</option>
                        <option value="Marvisur">Marvisur</option>
                        <option value="Otra agencia">Otra agencia</option>
                      </select>
                    </div>
                    {customer.agency === 'Otra agencia' && (
                      <div>
                        <label htmlFor="order-agency-other" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                          Nombre de la agencia *
                        </label>
                        <input
                          id="order-agency-other"
                          type="text"
                          value={customer.agencyOther}
                          onChange={(e) => updateField('agencyOther', e.target.value)}
                          placeholder="Indica la agencia de tu preferencia"
                          className="field-input"
                        />
                      </div>
                    )}
                  </div>
                )}

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-[var(--espresso)] mb-1">
                    Medio de pago preferido
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        ['yape_plin', 'Yape / Plin'],
                        ['transfer', 'Transferencia'],
                        ['cash', 'Efectivo'],
                      ] as Array<[PaymentMethod, string]>
                    ).map(([val, label]) => (
                      <label
                        key={val}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-medium cursor-pointer text-center ${
                          customer.paymentMethod === val
                            ? 'border-[var(--olive)] bg-[#f4f7f2] text-[var(--olive)] font-semibold'
                            : 'border-[var(--border-warm)] bg-white text-[var(--cocoa)]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={val}
                          checked={customer.paymentMethod === val}
                          onChange={() => updateField('paymentMethod', val)}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="order-notes" className="mb-1 block text-xs font-semibold text-[var(--espresso)]">
                    Nota adicional (opcional)
                  </label>
                  <textarea
                    id="order-notes"
                    value={customer.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Horario ideal, consulta por docena/caja, etc."
                    className="field-textarea"
                  />
                </div>

                {formError && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[var(--danger)]"
                  >
                    {formError}
                  </p>
                )}

                {statusMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
                  >
                    {statusMessage}
                  </p>
                )}

                <div className="space-y-2 pt-1 pb-2">
                  <button
                    type="submit"
                    className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1f7a4d] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#19633e] transition-colors cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Enviar pedido por WhatsApp ({formatPhoneDisplay(settings.whatsapp_primary)})
                  </button>

                  {settings.whatsapp_secondary && (
                    <button
                      type="button"
                      onClick={() => handleSendWhatsApp(settings.whatsapp_secondary)}
                      className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--olive)]/40 bg-[#f4f7f2] px-4 text-xs font-semibold text-[var(--olive)] hover:bg-[var(--olive)] hover:text-white transition-colors cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      También atendemos en: {formatPhoneDisplay(settings.whatsapp_secondary)}
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
