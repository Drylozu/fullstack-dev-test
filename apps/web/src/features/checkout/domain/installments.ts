export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 24, 36] as const;

export type Installments = (typeof INSTALLMENT_OPTIONS)[number];

export const DEFAULT_INSTALLMENTS: Installments = 1;

export function isInstallments(value: unknown): value is Installments {
  return (INSTALLMENT_OPTIONS as readonly unknown[]).includes(value);
}
