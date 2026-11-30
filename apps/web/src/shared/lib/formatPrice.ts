const CENTS_PER_PESO = 100;

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatPrice(priceInCents: number): string {
  return copFormatter.format(priceInCents / CENTS_PER_PESO);
}
