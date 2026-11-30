import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../../../app/store';
import { Button } from '../../../../shared/ui/Button';
import {
  useGetAcceptanceContractsQuery,
  useTokenizeCardMutation,
  type AcceptanceContracts,
} from '../../api/paymentGatewayApi';
import { onlyDigits, parseExpiry } from '../../domain/card';
import { normalizeDelivery } from '../../domain/delivery';
import {
  firstInvalidField,
  type PaymentFieldName,
  type PaymentFormValues,
} from '../../domain/paymentForm';
import {
  checkoutClosed,
  paymentDetailsSubmitted,
  selectCheckoutDelivery,
  selectCheckoutInstallments,
} from '../../state/checkoutSlice';
import { CardFields } from './CardFields';
import { DeliveryFields } from './DeliveryFields';
import { InstallmentsField } from './InstallmentsField';
import styles from './PaymentModal.module.css';
import { TermsFields } from './TermsFields';
import { usePaymentForm } from './usePaymentForm';

function focusField(form: HTMLFormElement | null, field: PaymentFieldName) {
  const element = form?.elements.namedItem(field);
  if (element instanceof HTMLElement) element.focus();
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.closeIcon}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function PaymentModal() {
  const dispatch = useAppDispatch();
  const savedDelivery = useAppSelector(selectCheckoutDelivery);
  const savedInstallments = useAppSelector(selectCheckoutInstallments);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const contractsQuery = useGetAcceptanceContractsQuery();
  const [tokenizeCard, tokenization] = useTokenizeCardMutation();
  const pendingTokenization = useRef<ReturnType<typeof tokenizeCard>>(null);
  const [hasTokenizationError, setHasTokenizationError] = useState(false);
  // Card details live only in this component, so they are gone as soon as the modal closes.
  const form = usePaymentForm({
    ...savedDelivery,
    installments: savedInstallments,
    cardNumber: '',
    cardHolder: '',
    expiry: '',
    cvc: '',
    acceptsTerms: false,
    acceptsPersonalData: false,
  });

  useEffect(() => {
    dialogRef.current?.showModal();
    focusField(formRef.current, 'cardNumber');
  }, []);

  useEffect(() => () => pendingTokenization.current?.abort(), []);

  const submitPayment = async (values: PaymentFormValues, contracts: AcceptanceContracts) => {
    const expiry = parseExpiry(values.expiry);
    if (!expiry) return;
    setHasTokenizationError(false);
    const request = tokenizeCard({
      number: onlyDigits(values.cardNumber),
      cvc: values.cvc,
      expMonth: expiry.month,
      expYear: expiry.year,
      cardHolder: values.cardHolder.trim(),
    });
    pendingTokenization.current = request;
    try {
      const card = await request.unwrap();
      dispatch(
        paymentDetailsSubmitted({
          delivery: normalizeDelivery(values),
          installments: values.installments,
          card: { brand: card.brand, lastFour: card.lastFour },
          paymentSession: {
            cardToken: card.cardToken,
            termsToken: contracts.termsToken,
            personalDataToken: contracts.personalDataToken,
          },
        }),
      );
    } catch {
      setHasTokenizationError(true);
    } finally {
      pendingTokenization.current = null;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalidField = firstInvalidField(form.validateAll());
    if (invalidField) {
      focusField(event.currentTarget, invalidField);
      return;
    }
    if (contractsQuery.data) void submitPayment(form.values, contractsQuery.data);
  };

  const isTokenizing = tokenization.isLoading;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={styles.dialog}
      onClose={() => dispatch(checkoutClosed())}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Pago con tarjeta
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          className={styles.closeButton}
          onClick={() => dialogRef.current?.close()}
        >
          <CloseIcon />
        </button>
      </header>
      <form ref={formRef} noValidate className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.body}>
          <CardFields form={form} />
          <InstallmentsField form={form} />
          <DeliveryFields form={form} />
          <TermsFields
            form={form}
            contracts={contractsQuery.data}
            hasContractsError={contractsQuery.isError}
            onRetryContracts={() => void contractsQuery.refetch()}
          />
        </div>
        <div className={styles.footer}>
          {hasTokenizationError && (
            <p role="alert" className={styles.submitError}>
              No pudimos validar la tarjeta. Revisa los datos y vuelve a intentarlo.
            </p>
          )}
          <Button type="submit" fullWidth disabled={!contractsQuery.data || isTokenizing}>
            {isTokenizing ? 'Validando tarjeta…' : 'Continuar'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
