import type { ComponentProps } from 'react';
import { classNames } from '../lib/classNames';
import styles from './CloseButton.module.css';

type CloseButtonProps = Omit<ComponentProps<'button'>, 'type' | 'children'>;

export function CloseButton({ className, ...buttonProps }: CloseButtonProps) {
  return (
    <button
      type="button"
      aria-label="Cerrar"
      className={classNames(styles.closeButton, className)}
      {...buttonProps}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
