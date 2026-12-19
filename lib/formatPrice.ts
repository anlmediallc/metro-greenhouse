export function formatPriceCents(priceCents?: number) {
  if (typeof priceCents !== 'number') return null;
  const value = priceCents / 100;
  if (!Number.isFinite(value) || Number.isNaN(value)) return null;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}
