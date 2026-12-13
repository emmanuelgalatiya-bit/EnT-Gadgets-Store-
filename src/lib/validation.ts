import type { PaymentMethod, ProductCategory, ProductFormInput } from '../types/pos';

// Verbatim constants & patterns synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  SKU_MAX: 32,
  SKU_PATTERN: /^[A-Za-z0-9\-_]+$/,
  NAME_MAX: 100,
  STORE_NAME_MAX: 80,
  LOCATION_MAX: 80,
  PHONE_MAX: 32,
  RECEIPT_FOOTER_MAX: 160,
  MODEL_MAX: 80,
  IMAGE_URL_MAX: 300,
  RECEIPT_NO_MAX: 32,
  RECEIPT_NO_PATTERN: /^[A-Za-z0-9\-]+$/,
  PAYMENT_REF_MAX: 64,
  CUSTOMER_NAME_MAX: 80,
  ITEMS_SUMMARY_MAX: 300,
  NOTE_MAX: 160,
} as const;

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  cases: 'Phone Cases',
  chargers: 'Chargers',
  cables: 'Cables & Power',
  accessories: 'Accessories',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash (MWK)',
  airtel_money: 'Airtel Money',
  tnm_mpamba: 'TNM Mpamba',
  card: 'Bank Card / POS',
};

export function formatMwk(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `MWK ${safe.toLocaleString('en-US')}`;
}

export function formatShortMwk(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `MK ${safe.toLocaleString('en-US')}`;
}

export function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeSku(value: string): string {
  const cleaned = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Za-z0-9\-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, FIELD_LIMITS.SKU_MAX);
  return cleaned;
}

export function validateProductInput(input: ProductFormInput): { valid: boolean; error?: string } {
  const sku = sanitizeSku(input.sku);
  if (!sku || !FIELD_LIMITS.SKU_PATTERN.test(sku)) {
    return { valid: false, error: 'SKU must use letters, numbers, hyphens, or underscores (1–32 chars).' };
  }
  const name = input.name.trim();
  if (name.length < 1 || name.length > FIELD_LIMITS.NAME_MAX) {
    return { valid: false, error: `Product name must be between 1 and ${FIELD_LIMITS.NAME_MAX} characters.` };
  }
  const model = input.compatibleModel.trim();
  if (model.length < 1 || model.length > FIELD_LIMITS.MODEL_MAX) {
    return { valid: false, error: `Compatible model or spec must be 1–${FIELD_LIMITS.MODEL_MAX} characters.` };
  }
  if (!Number.isFinite(input.costPriceMwk) || input.costPriceMwk < 0) {
    return { valid: false, error: 'Cost price in MWK cannot be negative.' };
  }
  if (!Number.isFinite(input.sellingPriceMwk) || input.sellingPriceMwk <= 0) {
    return { valid: false, error: 'Selling price in MWK must be greater than zero.' };
  }
  if (!Number.isInteger(input.stockQty) || input.stockQty < 0) {
    return { valid: false, error: 'Stock quantity must be a whole number (0 or greater).' };
  }
  if (!Number.isInteger(input.lowStockThreshold) || input.lowStockThreshold < 0) {
    return { valid: false, error: 'Low-stock alert threshold must be 0 or greater.' };
  }
  if (input.imageUrl.trim().length > FIELD_LIMITS.IMAGE_URL_MAX) {
    return { valid: false, error: `Image path must be ${FIELD_LIMITS.IMAGE_URL_MAX} characters or less.` };
  }
  return { valid: true };
}
