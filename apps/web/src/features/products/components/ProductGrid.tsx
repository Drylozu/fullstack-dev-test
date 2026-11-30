import type { Product, Stock } from '../api/types';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import styles from './ProductGrid.module.css';

const SKELETON_CARD_COUNT = 4;

type ProductGridProps = {
  products: Product[];
  stock: Stock[] | undefined;
  isStockLoading: boolean;
};

export function ProductGrid({ products, stock, isStockLoading }: ProductGridProps) {
  const availableUnitsByProduct = new Map(
    stock?.map(({ productId, availableUnits }) => [productId, availableUnits]),
  );

  return (
    // Safari drops the list role when list-style is none, so it is set explicitly.
    <ul role="list" className={styles.grid}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            availableUnits={availableUnitsByProduct.get(product.id)}
            isStockLoading={isStockLoading}
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton() {
  return (
    <div role="status" aria-label="Cargando productos" className={styles.grid}>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}
