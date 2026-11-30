import { Link, type LinkProps } from 'react-router';
import { classNames } from '../lib/classNames';
import styles from './Button.module.css';

type ButtonLinkProps = LinkProps & {
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
};

export function ButtonLink({
  variant = 'primary',
  fullWidth = false,
  className,
  ...linkProps
}: ButtonLinkProps) {
  return (
    <Link
      className={classNames(
        styles.button,
        styles[variant],
        fullWidth && styles.fullWidth,
        className,
      )}
      {...linkProps}
    />
  );
}
