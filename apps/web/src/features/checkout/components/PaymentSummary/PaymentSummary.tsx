import { useEffect, useId, useRef, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '../../../../app/store';
import { buildImageSources, SMALL_IMAGE_WIDTH } from '../../../../shared/lib/buildImageSources';
import { formatPrice } from '../../../../shared/lib/formatPrice';
import { Button } from '../../../../shared/ui/Button';
import { CloseButton } from '../../../../shared/ui/CloseButton';
import { ErrorMessage } from '../../../../shared/ui/ErrorMessage';
import { invalidateStock } from '../../../products/api/productsApi';
import type { Product } from '../../../products/api/types';
import { hasApiErrorCode } from '../../api/apiErrors';
import { useCreateTransactionMutation, useGetQuoteQuery } from '../../api/checkoutApi';
import { toCreateTransactionRequest } from '../../api/createTransactionRequest';
import type { CheckoutQuote } from '../../api/types';
import { formatInstallments } from '../../domain/installments';
import { formatUnits } from '../../domain/units';
import {
  checkoutClosed,
  paymentEditRequested,
  paymentSubmitted,
  PURCHASE_QUANTITY,
  selectCheckoutCard,
  selectCheckoutDelivery,
  selectCheckoutInstallments,
  selectPaymentSession,
  type CardSummary,
  type PaymentSession,
} from '../../state/checkoutSlice';
import { MaskedCard } from '../MaskedCard/MaskedCard';
import styles from './PaymentSummary.module.css';
import { QuoteBreakdown } from './QuoteBreakdown';

function payButtonLabel(isProcessing: boolean, quote: CheckoutQuote | undefined): string {
  if (isProcessing) return 'Procesando pago…';
  return quote ? `Pagar ${formatPrice(quote.totalInCents)}` : 'Pagar';
}

type PaymentSummaryProps = {
  product: Product;
};

export function PaymentSummary({ product }: PaymentSummaryProps) {
  const card = useAppSelector(selectCheckoutCard);
  const paymentSession = useAppSelector(selectPaymentSession);
  if (!card || !paymentSession) return null;
  return <PaymentSummaryDialog product={product} card={card} paymentSession={paymentSession} />;
}

type PaymentSummaryDialogProps = PaymentSummaryProps & {
  card: CardSummary;
  paymentSession: PaymentSession;
};

function PaymentSummaryDialog({ product, card, paymentSession }: PaymentSummaryDialogProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const delivery = useAppSelector(selectCheckoutDelivery);
  const installments = useAppSelector(selectCheckoutInstallments);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const quoteQuery = useGetQuoteQuery({ productId: product.id, quantity: PURCHASE_QUANTITY });
  const [createTransaction, creation] = useCreateTransactionMutation();
  // Blocks a second click that lands before React renders the disabled button.
  const isPaymentInFlight = useRef(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const quote = quoteQuery.isError ? undefined : quoteQuery.currentData;
  const isOutOfStock = hasApiErrorCode(creation.error, 'OUT_OF_STOCK');
  const hasPaymentError = creation.isError && !isOutOfStock;
  // Stays true after the 201 too, until the result page replaces this one.
  const isProcessing = creation.isLoading || creation.isSuccess;
  const canPay = quote !== undefined && !isProcessing && !isOutOfStock;

  const pay = async () => {
    if (isPaymentInFlight.current) return;
    isPaymentInFlight.current = true;
    try {
      const transaction = await createTransaction(
        toCreateTransactionRequest({
          productId: product.id,
          quantity: PURCHASE_QUANTITY,
          delivery,
          installments,
          card,
          paymentSession,
        }),
      ).unwrap();
      dispatch(paymentSubmitted());
      void navigate(`/checkout/result/${encodeURIComponent(transaction.id)}`);
    } catch {
      // The mutation state already holds the error that the footer shows.
    } finally {
      isPaymentInFlight.current = false;
    }
  };

  const preventCloseWhileProcessing = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (isProcessing) event.preventDefault();
  };

  const closeCheckout = () => {
    dispatch(checkoutClosed());
    if (isOutOfStock) dispatch(invalidateStock(product.id));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-modal="true"
      className={styles.sheet}
      onCancel={preventCloseWhileProcessing}
      onClose={closeCheckout}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Resumen del pago
        </h2>
        <CloseButton disabled={isProcessing} onClick={() => dialogRef.current?.close()} />
      </header>
      <div className={styles.body}>
        <div className={styles.product}>
          <img
            className={styles.thumbnail}
            src={buildImageSources(product.imageUrl).smallSrc}
            alt=""
            width={SMALL_IMAGE_WIDTH}
            height={SMALL_IMAGE_WIDTH}
          />
          <div className={styles.productInfo}>
            <p className={styles.productName}>{product.name}</p>
            <p className={styles.muted}>{formatUnits(PURCHASE_QUANTITY)}</p>
          </div>
        </div>
        <section className={styles.section} aria-labelledby={`${titleId}-card`}>
          <h3 id={`${titleId}-card`} className={styles.sectionTitle}>
            Tarjeta
          </h3>
          <MaskedCard brand={card.brand} lastFour={card.lastFour} />
          <p className={styles.muted}>{formatInstallments(installments)}</p>
        </section>
        <section className={styles.section} aria-labelledby={`${titleId}-delivery`}>
          <h3 id={`${titleId}-delivery`} className={styles.sectionTitle}>
            Entregar a
          </h3>
          <p className={styles.deliveryLines}>
            <span>{delivery.fullName}</span>
            <span>{delivery.address}</span>
            <span>{`${delivery.city}, ${delivery.department}`}</span>
          </p>
        </section>
        <QuoteBreakdown
          quote={quote}
          hasError={quoteQuery.isError}
          onRetry={() => void quoteQuery.refetch()}
        />
      </div>
      <div className={styles.footer}>
        {isOutOfStock && (
          <div role="alert" className={styles.outOfStock}>
            <p>Este producto se agotó mientras completabas el pago.</p>
            <Button variant="secondary" onClick={() => dialogRef.current?.close()}>
              Volver al producto
            </Button>
          </div>
        )}
        {hasPaymentError && (
          <ErrorMessage
            message="No pudimos procesar el pago. Vuelve a intentarlo."
            onRetry={() => void pay()}
          />
        )}
        <Button fullWidth disabled={!canPay} onClick={() => void pay()}>
          {payButtonLabel(isProcessing, quote)}
        </Button>
        <Button
          fullWidth
          variant="secondary"
          disabled={isProcessing}
          onClick={() => dispatch(paymentEditRequested())}
        >
          Editar datos
        </Button>
      </div>
    </dialog>
  );
}
