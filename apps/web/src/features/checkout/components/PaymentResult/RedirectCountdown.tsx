import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import styles from './PaymentResult.module.css';

export const REDIRECT_DELAY_SECONDS = 10;
const ONE_SECOND_MS = 1_000;

export function RedirectCountdown({ to }: { to: string }) {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_DELAY_SECONDS);

  useEffect(() => {
    if (secondsLeft === 0) {
      // Replaces the result so the back button doesn't start the countdown again.
      void navigate(to, { replace: true });
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), ONE_SECOND_MS);
    return () => clearTimeout(timer);
  }, [secondsLeft, navigate, to]);

  return (
    <p aria-live="polite" aria-atomic="true" className={styles.countdown}>
      {`Te llevamos al producto en ${secondsLeft} s`}
    </p>
  );
}
