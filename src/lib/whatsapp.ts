import { formatMoney } from './format';

/**
 * WhatsApp ordering.
 *
 * This is the shop's entire "checkout". There is no cart, no account and no payment
 * on the site: a customer opens a chat, the owner confirms availability and price,
 * the goods change hands and money is paid in cash. The order is recorded afterwards
 * in the admin, which is what moves stock — a click here must never do so.
 *
 * ## Why the message is built on the server-side model
 *
 * The prefilled text carries the product name, its SKU and its price, so the owner
 * knows what the enquiry is about without asking. That relies on the price being
 * current: it is read from the same product data the page rendered, not from a
 * client-side cache that could be a version behind.
 */

/**
 * Build a `wa.me` deep link.
 *
 * The number must be digits only, with the country code and no `+`. The admin
 * settings form enforces that shape, because any punctuation here produces a link
 * that opens nothing — the worst possible failure, since the customer believes they
 * contacted the shop.
 */
export function whatsappLink(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface ProductEnquiryInput {
  name: string;
  sku: string | null;
  sellingPrice: string;
  currencySymbol: string;
  /** Absolute URL of the product page, so the owner can see what the customer saw. */
  productUrl?: string;
}

/**
 * The prefilled enquiry for a product.
 *
 * Kept as a plain multi-line message rather than a template with placeholders: the
 * owner reads these all day, and a message that looks like a form submission is
 * harder to scan than one that reads like a person. Arabic labels only — the values
 * interpolated into them (a product name, a code) may be in either script.
 *
 *     مرحباً، أود الاستفسار عن:
 *     قاطع كهربائي شنايدر 16 أمبير
 *     رمز المنتج: SCH-16A-1P
 *     السعر: $7.50
 */
export function productEnquiryMessage(input: ProductEnquiryInput): string {
  const lines = [
    'مرحباً، أود الاستفسار عن:',
    input.name,
    ...(input.sku ? [`رمز المنتج: ${input.sku}`] : []),
    `السعر: ${formatMoney(input.sellingPrice, input.currencySymbol)}`,
    ...(input.productUrl ? ['', input.productUrl] : []),
  ];

  return lines.join('\n');
}

/** A general enquiry, for the contact page and the header. */
export function generalEnquiryMessage(storeName: string): string {
  return `مرحباً ${storeName}، أود الاستفسار عن منتج.`;
}

/**
 * A link to the shop's WhatsApp for a set of products.
 *
 * Not used for the "order" flow (each product has its own button) but for the
 * "ask about something not listed" case, which every hardware shop has.
 */
export function multiProductEnquiryMessage(
  storeName: string,
  products: Array<{ name: string; sku: string | null }>,
): string {
  if (products.length === 0) {
    return generalEnquiryMessage(storeName);
  }

  return [
    `مرحباً ${storeName}، أود الاستفسار عن هذه المنتجات:`,
    ...products.map((product) => (product.sku ? `- ${product.name} (${product.sku})` : `- ${product.name}`)),
  ].join('\n');
}
