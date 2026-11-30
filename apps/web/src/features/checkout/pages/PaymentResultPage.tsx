import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useAppDispatch } from '../../../app/store';
import { Container } from '../../../shared/ui/Container';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { Skeleton } from '../../../shared/ui/Skeleton';
import { isTransactionNotFound } from '../api/apiErrors';
import { useTransactionPolling } from '../api/useTransactionPolling';
import { TransactionResult } from '../components/PaymentResult/TransactionResult';
import { isFinalStatus } from '../domain/transactionStatus';
import { checkoutCompleted } from '../state/checkoutSlice';
import styles from './PaymentResultPage.module.css';

function TransactionNotFound() {
  return (
    <Container as="main" className={styles.page}>
      <h1 className={styles.notFoundTitle}>No encontramos esta transacción</h1>
      <Link to="/" className={styles.storeLink}>
        Ir a la tienda
      </Link>
    </Container>
  );
}

function TransactionSkeleton() {
  return (
    <div role="status" aria-label="Cargando pago" className={styles.skeleton}>
      <Skeleton shape="shortLine" />
      <Skeleton shape="line" />
      <Skeleton shape="line" />
    </div>
  );
}

export function PaymentResultPage() {
  const { transactionId } = useParams();
  const dispatch = useAppDispatch();
  const transactionQuery = useTransactionPolling(transactionId);
  const transaction = transactionQuery.data;
  const isFinal = transaction !== undefined && isFinalStatus(transaction.status);

  useEffect(() => {
    if (isFinal) dispatch(checkoutCompleted());
  }, [isFinal, dispatch]);

  if (!transaction && isTransactionNotFound(transactionQuery.error)) {
    return <TransactionNotFound />;
  }

  return (
    <Container as="main" className={styles.page}>
      {transaction && (
        <TransactionResult
          transaction={transaction}
          hasTimedOut={transactionQuery.hasTimedOut}
          isChecking={transactionQuery.isFetching}
          onCheckAgain={transactionQuery.checkAgain}
        />
      )}
      {!transaction && transactionQuery.isError && (
        <ErrorMessage
          message="No pudimos consultar el pago. Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => void transactionQuery.refetch()}
        />
      )}
      {!transaction && !transactionQuery.isError && <TransactionSkeleton />}
    </Container>
  );
}
