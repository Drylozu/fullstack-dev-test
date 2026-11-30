import { classNames } from '../lib/classNames';
import styles from './Skeleton.module.css';

type SkeletonProps = {
  shape: 'line' | 'shortLine' | 'square';
  className?: string;
};

export function Skeleton({ shape, className }: SkeletonProps) {
  return (
    <span aria-hidden="true" className={classNames(styles.skeleton, styles[shape], className)} />
  );
}
