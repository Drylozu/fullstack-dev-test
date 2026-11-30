export function formatUnits(quantity: number): string {
  return quantity === 1 ? '1 unidad' : `${quantity} unidades`;
}
