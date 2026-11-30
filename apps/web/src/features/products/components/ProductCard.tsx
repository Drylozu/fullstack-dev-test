import { Link } from 'react-router';
import { buildImageSources, SMALL_IMAGE_WIDTH } from '../../../shared/lib/buildImageSources';
import { formatPrice } from '../../../shared/lib/formatPrice';
import { Skeleton } from '../../../shared/ui/Skeleton';
import type { Product } from '../api/types';
import styles from './ProductCard.module.css';
import { StockLabel } from './StockStatus';

type ProductCardProps = {
  product: Product;
  availableUnits: number | undefined;
  isStockLoading: boolean;
};

function CardStock({ availableUnits, isStockLoading }: Omit<ProductCardProps, 'product'>) {
  if (availableUnits !== undefined) return <StockLabel availableUnits={availableUnits} />;
  // Without the stock the card stays useful, and the product page explains the error.
  return isStockLoading ? <Skeleton shape="shortLine" /> : null;
}

export function ProductCard({ product, availableUnits, isStockLoading }: ProductCardProps) {
  const { smallSrc } = buildImageSources(product.imageUrl);

  return (
    <Link to={`/products/${product.id}`} className={styles.card}>
      <img
        className={styles.image}
        src={smallSrc}
        alt={product.name}
        width={SMALL_IMAGE_WIDTH}
        height={SMALL_IMAGE_WIDTH}
        loading="lazy"
        decoding="async"
      />
      <div className={styles.body}>
        <h2 className={styles.name}>{product.name}</h2>
        <p className={styles.price}>{formatPrice(product.priceInCents)}</p>
        <div className={styles.stock}>
          <CardStock availableUnits={availableUnits} isStockLoading={isStockLoading} />
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className={styles.card}>
      <Skeleton shape="square" />
      <div className={styles.body}>
        <Skeleton shape="line" />
        <Skeleton shape="shortLine" />
      </div>
    </div>
  );
}
