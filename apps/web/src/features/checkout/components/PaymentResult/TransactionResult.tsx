import { useId } from 'react';
import { formatPrice } from '../../../../shared/lib/formatPrice';
import { Button } from '../../../../shared/ui/Button';
import { ButtonLink } from '../../../../shared/ui/ButtonLink';
import type { Transaction } from '../../api/types';
import { formatInstallments } from '../../domain/installments';
import { isFinalStatus, type TransactionStatus } from '../../domain/transactionStatus';
import { MaskedCard } from '../MaskedCard/MaskedCard';
import styles from './PaymentResult.module.css';
import { RedirectCountdown } from './RedirectCountdown';
import { StatusIcon } from './StatusIcon';

const STATUS_TEXT: Record<TransactionStatus, { title: string; description?: string }> = {
  PENDING: { title: 'Procesando tu pago', description: 'Esto puede tardar unos segundos.' },
  APPROVED: { title: 'Pago aprobado' },
  DECLINED: {
    title: 'Pago rechazado',
    description: 'Tu banco no aprobó el pago. No se hizo ningún cobro.',
  },
  ERROR: {
    title: 'No pudimos procesar el pago',
    description: 'No se hizo ningún cobro. Puedes intentarlo de nuevo.',
  },
  VOIDED: { title: 'Pago anulado' },
};

function ApprovedDetails({ transaction }: { transaction: Transaction }) {
  return (
    <>
      <dl className={styles.details}>
        <div className={styles.detailRow}>
          <dt>Referencia</dt>
          <dd className={styles.reference}>{transaction.reference}</dd>
        </div>
        <div className={styles.detailRow}>
          <dt>Total</dt>
          <dd>{formatPrice(transaction.totalInCents)}</dd>
        </div>
        <div className={styles.detailRow}>
          <dt>Tarjeta</dt>
          <dd>
            <MaskedCard brand={transaction.cardBrand} lastFour={transaction.cardLastFour} />
          </dd>
        </div>
        <div className={styles.detailRow}>
          <dt>Cuotas</dt>
          <dd>{formatInstallments(transaction.installments)}</dd>
        </div>
      </dl>
      <p className={styles.shipping}>
        {`Lo enviaremos a ${transaction.delivery.address}, ${transaction.delivery.city}.`}
      </p>
    </>
  );
}

type PendingTimeoutProps = {
  isChecking: boolean;
  onCheckAgain: () => void;
};

function PendingTimeout({ isChecking, onCheckAgain }: PendingTimeoutProps) {
  return (
    <div className={styles.timeout}>
      <p>Seguimos esperando la confirmación del banco.</p>
      <Button variant="secondary" disabled={isChecking} onClick={onCheckAgain}>
        Consultar de nuevo
      </Button>
    </div>
  );
}

type TransactionResultProps = {
  transaction: Transaction;
  hasTimedOut: boolean;
  isChecking: boolean;
  onCheckAgain: () => void;
};

export function TransactionResult({
  transaction,
  hasTimedOut,
  isChecking,
  onCheckAgain,
}: TransactionResultProps) {
  const titleId = useId();
  const { status } = transaction;
  const text = STATUS_TEXT[status];
  const isFinal = isFinalStatus(status);

  return (
    <section aria-labelledby={titleId} className={styles.result}>
      <div role="status" className={styles.statusHeader}>
        <StatusIcon status={status} />
        <h1 id={titleId} className={styles.title}>
          {text.title}
        </h1>
        {text.description && !hasTimedOut && (
          <p className={styles.description}>{text.description}</p>
        )}
      </div>
      {hasTimedOut && <PendingTimeout isChecking={isChecking} onCheckAgain={onCheckAgain} />}
      {status === 'APPROVED' && <ApprovedDetails transaction={transaction} />}
      {isFinal && (
        <div className={styles.actions}>
          <ButtonLink to="/" fullWidth>
            Volver a la tienda
          </ButtonLink>
          <RedirectCountdown to={`/products/${encodeURIComponent(transaction.productId)}`} />
        </div>
      )}
    </section>
  );
}
