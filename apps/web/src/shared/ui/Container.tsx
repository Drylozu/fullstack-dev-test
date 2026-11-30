import type { ReactNode } from 'react';
import { classNames } from '../lib/classNames';
import styles from './Container.module.css';

type ContainerProps = {
  as?: 'div' | 'main';
  className?: string;
  children: ReactNode;
};

export function Container({ as: Element = 'div', className, children }: ContainerProps) {
  return <Element className={classNames(styles.container, className)}>{children}</Element>;
}
