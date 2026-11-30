import { useId } from 'react';
import { Button } from '../../../shared/ui/Button';
import styles from './BuyBar.module.css';

export type PurchaseAvailability = 'checking' | 'available' | 'soldOut' | 'unknown';

const HELP_BY_AVAILABILITY: Record<PurchaseAvailability, string | null> = {
  checking: null,
  available: null,
  soldOut: 'Este producto está agotado por ahora.',
  unknown: 'No podemos confirmar si hay unidades. Recarga la página para intentarlo de nuevo.',
};

type BuyBarProps = {
  availability: PurchaseAvailability;
};

export function BuyBar({ availability }: BuyBarProps) {
  const helpId = useId();
  const help = HELP_BY_AVAILABILITY[availability];

  const handlePayWithCard = () => {
    // The card payment modal arrives in the next PR.
  };

  return (
    <div className={styles.buyBar}>
      <Button
        fullWidth
        disabled={availability !== 'available'}
        aria-describedby={help ? helpId : undefined}
        onClick={handlePayWithCard}
      >
        Pagar con tarjeta de crédito
      </Button>
      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
    </div>
  );
}
