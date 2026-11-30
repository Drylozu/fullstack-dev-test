import { useEffect, useId, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/store';
import { Button } from '../../../shared/ui/Button';
import { PaymentModal } from '../../checkout/components/PaymentModal/PaymentModal';
import {
  checkoutStarted,
  selectCheckoutProductId,
  selectCheckoutStep,
} from '../../checkout/state/checkoutSlice';
import styles from './BuyBar.module.css';

export type PurchaseAvailability = 'checking' | 'available' | 'soldOut' | 'unknown';

const HELP_BY_AVAILABILITY: Record<PurchaseAvailability, string | null> = {
  checking: null,
  available: null,
  soldOut: 'Este producto está agotado por ahora.',
  unknown: 'No podemos confirmar si hay unidades. Recarga la página para intentarlo de nuevo.',
};

type BuyBarProps = {
  productId: string;
  availability: PurchaseAvailability;
};

export function BuyBar({ productId, availability }: BuyBarProps) {
  const dispatch = useAppDispatch();
  const checkoutStep = useAppSelector(selectCheckoutStep);
  const checkoutProductId = useAppSelector(selectCheckoutProductId);
  const isPaymentModalOpen = checkoutStep === 'payment' && checkoutProductId === productId;
  const payButtonRef = useRef<HTMLButtonElement>(null);
  const wasPaymentModalOpen = useRef(isPaymentModalOpen);
  const helpId = useId();
  const help = HELP_BY_AVAILABILITY[availability];

  // The modal can open on its own after a reload, so the browser has no earlier focus to restore.
  useEffect(() => {
    if (wasPaymentModalOpen.current && !isPaymentModalOpen) payButtonRef.current?.focus();
    wasPaymentModalOpen.current = isPaymentModalOpen;
  }, [isPaymentModalOpen]);

  return (
    <div className={styles.buyBar}>
      <Button
        ref={payButtonRef}
        fullWidth
        disabled={availability !== 'available'}
        aria-describedby={help ? helpId : undefined}
        onClick={() => dispatch(checkoutStarted(productId))}
      >
        Pagar con tarjeta de crédito
      </Button>
      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
      {isPaymentModalOpen && <PaymentModal />}
    </div>
  );
}
