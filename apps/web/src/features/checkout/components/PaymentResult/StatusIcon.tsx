import { classNames } from '../../../../shared/lib/classNames';
import type { TransactionStatus } from '../../domain/transactionStatus';
import styles from './PaymentResult.module.css';

const ICON_PATHS: Record<TransactionStatus, string> = {
  PENDING: 'M12 7v5l3 2',
  APPROVED: 'M7.5 12.5l3 3 6-6.5',
  DECLINED: 'M9 9l6 6M15 9l-6 6',
  ERROR: 'M12 7.5v5.5M12 16.5v.01',
  VOIDED: 'M8 12h8',
};

const TONE_BY_STATUS: Record<TransactionStatus, string> = {
  PENDING: styles.pending,
  APPROVED: styles.success,
  DECLINED: styles.danger,
  ERROR: styles.danger,
  VOIDED: styles.neutral,
};

export function StatusIcon({ status }: { status: TransactionStatus }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={classNames(styles.statusIcon, TONE_BY_STATUS[status])}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d={ICON_PATHS[status]} />
    </svg>
  );
}
