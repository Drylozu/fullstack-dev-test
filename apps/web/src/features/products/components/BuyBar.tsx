import { useEffect, useId, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/store';
import { Button } from '../../../shared/ui/Button';
import { PaymentModal } from '../../checkout/components/PaymentModal/PaymentModal';
import { PaymentSummary } from '../../checkout/components/PaymentSummary/PaymentSummary';
import {
  checkoutClosed,
  checkoutStarted,
  selectOpenCheckoutDialog,
} from '../../checkout/state/checkoutSlice';
import type { Product } from '../api/types';
import styles from './BuyBar.module.css';

export type PurchaseAvailability = 'checking' | 'available' | 'soldOut' | 'unknown';

const HELP_BY_AVAILABILITY: Record<PurchaseAvailability, string | null> = {
  checking: null,
  available: null,
  soldOut: 'Este producto está agotado por ahora.',
  unknown: 'No podemos confirmar si hay unidades. Recarga la página para intentarlo de nuevo.',
};

type BuyBarProps = {
  product: Product;
  availability: PurchaseAvailability;
};

export function BuyBar({ product, availability }: BuyBarProps) {
  const dispatch = useAppDispatch();
  const checkoutDialog = useAppSelector((state) => selectOpenCheckoutDialog(state, product.id));
  const openDialog = availability === 'available' ? checkoutDialog : null;
  const isCheckoutOpen = openDialog !== null;
  const payButtonRef = useRef<HTMLButtonElement>(null);
  const wasCheckoutOpen = useRef(isCheckoutOpen);
  const helpId = useId();
  const help = HELP_BY_AVAILABILITY[availability];

  // The checkout can come back from a reload or stay open while the last unit sells.
  useEffect(() => {
    if (availability === 'soldOut' && checkoutDialog) dispatch(checkoutClosed());
  }, [availability, checkoutDialog, dispatch]);

  // The checkout can open on its own after a reload, so the browser has no earlier focus to restore.
  useEffect(() => {
    if (wasCheckoutOpen.current && !isCheckoutOpen) payButtonRef.current?.focus();
    wasCheckoutOpen.current = isCheckoutOpen;
  }, [isCheckoutOpen]);

  return (
    <div className={styles.buyBar}>
      <Button
        ref={payButtonRef}
        fullWidth
        disabled={availability !== 'available'}
        aria-describedby={help ? helpId : undefined}
        onClick={() => dispatch(checkoutStarted(product.id))}
      >
        Pagar con tarjeta de crédito
      </Button>
      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
      {openDialog === 'payment' && <PaymentModal />}
      {openDialog === 'summary' && <PaymentSummary product={product} />}
    </div>
  );
}
