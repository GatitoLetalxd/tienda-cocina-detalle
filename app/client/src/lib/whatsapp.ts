import type { CartItem, OrderCustomerDetails, Product, ProductVariant } from './types';
import { formatSoles } from './currency';

function cleanPhoneForWa(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9 && digits.startsWith('9')) {
    return `51${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const clean = cleanPhoneForWa(phone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildSearchInquiryMessage(storeName: string, query: string): string {
  const clean = query.trim();
  if (!clean) {
    return `Hola *${storeName}*, quisiera consultar por la disponibilidad de un producto.`;
  }
  return `Hola *${storeName}*, estuve buscando "${clean}" en su catálogo web. ¿Lo tienen disponible o algún modelo parecido?`;
}

export function buildSingleProductMessage(
  storeName: string,
  product: Product,
  variant: ProductVariant | null,
  quantity: number
): string {
  const unitCents = variant
    ? variant.price_retail_cents || product.price_retail_cents
    : product.price_retail_cents;
  const variantLine = variant ? `\n• Opción: ${variant.label}` : '';
  const priceLine =
    unitCents > 0
      ? `\n• Precio referencial: ${formatSoles(unitCents)} c/u`
      : '\n• Precio: por consultar';

  return `Hola *${storeName}*, me interesa este producto:\n\n• *${product.name}*${variantLine}\n• Cantidad: ${quantity}${priceLine}\n\n¿Tienen disponibilidad? También quisiera confirmar el envío.`;
}

export function buildCartOrderMessage(
  storeName: string,
  items: CartItem[],
  customer: OrderCustomerDetails
): string {
  const lines: string[] = [`Hola *${storeName}*, quiero realizar el siguiente pedido:`, ''];

  let hasUnpriced = false;
  let knownTotalCents = 0;

  items.forEach((item, idx) => {
    const varSuffix = item.variantLabel ? ` (${item.variantLabel})` : '';
    if (item.unitPriceCents > 0) {
      const subtotal = item.unitPriceCents * item.quantity;
      knownTotalCents += subtotal;
      lines.push(`${idx + 1}. ${item.productName}${varSuffix} × ${item.quantity} — ${formatSoles(subtotal)}`);
    } else {
      hasUnpriced = true;
      lines.push(`${idx + 1}. ${item.productName}${varSuffix} × ${item.quantity} — Precio a consultar`);
    }
  });

  lines.push('');
  if (!hasUnpriced && knownTotalCents > 0) {
    lines.push(`*Total referencial:* ${formatSoles(knownTotalCents)} (sin incluir envío)`);
  } else if (knownTotalCents > 0) {
    lines.push(`*Subtotal de productos con precio:* ${formatSoles(knownTotalCents)} + productos por cotizar`);
  } else {
    lines.push('*Total:* Por confirmar (precio y envío)');
  }

  lines.push('');
  lines.push('*Datos del cliente:*');
  lines.push(`• Nombre: ${customer.customerName.trim()}`);
  lines.push(`• Celular: ${customer.phone.trim()}`);

  if (customer.deliveryMethod === 'delivery_pm') {
    lines.push('• Modalidad: Delivery en Puerto Maldonado');
    lines.push(`• Dirección: ${customer.address.trim()}`);
    if (customer.reference.trim()) {
      lines.push(`• Referencia: ${customer.reference.trim()}`);
    }
  } else if (customer.deliveryMethod === 'province') {
    const agencyLabel =
      customer.agency === 'Otra agencia' && customer.agencyOther.trim()
        ? customer.agencyOther.trim()
        : customer.agency;
    lines.push('• Modalidad: Envío a provincia');
    lines.push(`• Ciudad / Departamento: ${customer.provinceCity.trim()}`);
    lines.push(`• Agencia preferida: ${agencyLabel}`);
  } else {
    lines.push('• Modalidad: Recojo en Puerto Maldonado');
  }

  const paymentLabels = {
    yape_plin: 'Yape / Plin',
    transfer: 'Transferencia bancaria',
    cash: 'Efectivo contra entrega',
  };
  lines.push(`• Pago preferido: ${paymentLabels[customer.paymentMethod]}`);

  if (customer.notes.trim()) {
    lines.push(`• Nota adicional: ${customer.notes.trim()}`);
  }

  lines.push('');
  lines.push('Quedo atento/a a la confirmación. ¡Gracias!');
  return lines.join('\n');
}
