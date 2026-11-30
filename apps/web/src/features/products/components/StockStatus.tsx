import type { ReactNode } from 'react';
import { Skeleton } from '../../../shared/ui/Skeleton';
import styles from './StockStatus.module.css';

type StockStatusProps = {
  availableUnits: number | undefined;
  hasError: boolean;
};

function availableUnitsLabel(availableUnits: number): string {
  return availableUnits === 1 ? '1 disponible' : `${availableUnits} disponibles`;
}

function StockStatusContent({ availableUnits, hasError }: StockStatusProps): ReactNode {
  if (hasError) {
    return <p className={styles.error}>No pudimos consultar las unidades disponibles.</p>;
  }
  if (availableUnits === undefined) {
    return <Skeleton shape="shortLine" />;
  }
  if (availableUnits === 0) {
    return <p className={styles.soldOut}>Agotado</p>;
  }
  return (
    <>
      <p className={styles.available}>{availableUnitsLabel(availableUnits)}</p>
      {availableUnits === 1 && <span className={styles.badge}>Queda 1 unidad</span>}
    </>
  );
}

export function StockStatus(props: StockStatusProps) {
  return (
    <div role="status" className={styles.stockStatus}>
      <StockStatusContent {...props} />
    </div>
  );
}
