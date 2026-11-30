import { classNames } from '../../../../shared/lib/classNames';
import { formatPrice } from '../../../../shared/lib/formatPrice';
import { ErrorMessage } from '../../../../shared/ui/ErrorMessage';
import { Skeleton } from '../../../../shared/ui/Skeleton';
import type { CheckoutQuote } from '../../api/types';
import styles from './PaymentSummary.module.css';

type QuoteBreakdownProps = {
  quote: CheckoutQuote | undefined;
  hasError: boolean;
  onRetry: () => void;
};

export function QuoteBreakdown({ quote, hasError, onRetry }: QuoteBreakdownProps) {
  if (hasError) {
    return (
      <ErrorMessage
        message="No pudimos calcular el total. Vuelve a intentarlo."
        onRetry={onRetry}
      />
    );
  }
  if (!quote) {
    return (
      <div role="status" aria-label="Cargando total" className={styles.breakdownSkeleton}>
        <Skeleton shape="line" />
        <Skeleton shape="line" />
        <Skeleton shape="line" />
        <Skeleton shape="line" />
      </div>
    );
  }
  return (
    <dl className={styles.breakdown}>
      <div className={styles.breakdownRow}>
        <dt>Producto</dt>
        <dd>{formatPrice(quote.productAmountInCents)}</dd>
      </div>
      <div className={styles.breakdownRow}>
        <dt>Tarifa base</dt>
        <dd>{formatPrice(quote.baseFeeInCents)}</dd>
      </div>
      <div className={styles.breakdownRow}>
        <dt>Envío</dt>
        <dd>{formatPrice(quote.deliveryFeeInCents)}</dd>
      </div>
      <div className={classNames(styles.breakdownRow, styles.totalRow)}>
        <dt>Total</dt>
        <dd>{formatPrice(quote.totalInCents)}</dd>
      </div>
    </dl>
  );
}
