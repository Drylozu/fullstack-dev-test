import { skipToken } from '@reduxjs/toolkit/query';
import { Link, useParams } from 'react-router';
import { classNames } from '../../../shared/lib/classNames';
import { buildImageSources, LARGE_IMAGE_WIDTH } from '../../../shared/lib/buildImageSources';
import { formatPrice } from '../../../shared/lib/formatPrice';
import { Container } from '../../../shared/ui/Container';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { Skeleton } from '../../../shared/ui/Skeleton';
import { isProductNotFound } from '../api/isProductNotFound';
import { useGetProductQuery, useGetStockQuery } from '../api/productsApi';
import type { Product, Stock } from '../api/types';
import { BuyBar, type PurchaseAvailability } from '../components/BuyBar';
import { StockStatus } from '../components/StockStatus';
import styles from './ProductDetailPage.module.css';

const PRODUCT_IMAGE_SIZES = '(min-width: 64rem) 32rem, (min-width: 44rem) 50vw, 100vw';

function toPurchaseAvailability(
  stock: Stock | undefined,
  hasStockError: boolean,
): PurchaseAvailability {
  if (hasStockError) return 'unknown';
  if (!stock) return 'checking';
  return stock.availableUnits > 0 ? 'available' : 'soldOut';
}

function BackToProductsLink() {
  return (
    <Link to="/" className={styles.backLink}>
      Volver a productos
    </Link>
  );
}

function ProductNotFound() {
  return (
    <Container as="main" className={styles.notFound}>
      <h1 className={styles.notFoundTitle}>No encontramos este producto</h1>
      <p>Puede que ya no esté disponible.</p>
      <Link to="/" className={styles.notFoundLink}>
        Ver todos los productos
      </Link>
    </Container>
  );
}

function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Cargando producto" className={styles.product}>
      <Skeleton shape="square" />
      <div className={styles.info}>
        <Skeleton shape="line" />
        <Skeleton shape="shortLine" />
        <Skeleton shape="line" />
      </div>
    </div>
  );
}

type ProductDetailsProps = {
  product: Product;
  stock: Stock | undefined;
  hasStockError: boolean;
};

function ProductDetails({ product, stock, hasStockError }: ProductDetailsProps) {
  const { src, srcSet } = buildImageSources(product.imageUrl);

  return (
    <article className={styles.product}>
      <img
        className={styles.image}
        src={src}
        srcSet={srcSet}
        sizes={PRODUCT_IMAGE_SIZES}
        alt={product.name}
        width={LARGE_IMAGE_WIDTH}
        height={LARGE_IMAGE_WIDTH}
        fetchPriority="high"
      />
      <div className={styles.info}>
        <h1 className={styles.name}>{product.name}</h1>
        <p className={styles.price}>{formatPrice(product.priceInCents)}</p>
        <StockStatus availableUnits={stock?.availableUnits} hasError={hasStockError} />
        <p className={styles.description}>{product.description}</p>
      </div>
    </article>
  );
}

export function ProductDetailPage() {
  const { productId } = useParams();
  const productQuery = useGetProductQuery(productId ?? skipToken);
  // Stock changes between visits, so it is always fetched again instead of read from the cache.
  const stockQuery = useGetStockQuery(productId ?? skipToken, { refetchOnMountOrArgChange: true });

  if (isProductNotFound(productQuery.error)) {
    return <ProductNotFound />;
  }

  const product = productQuery.currentData;
  const availability = toPurchaseAvailability(stockQuery.currentData, stockQuery.isError);
  const hasPurchaseHelp = availability === 'soldOut' || availability === 'unknown';

  return (
    <Container
      as="main"
      className={classNames(styles.page, product && hasPurchaseHelp && styles.pageWithPurchaseHelp)}
    >
      <BackToProductsLink />
      {productQuery.isError && (
        <ErrorMessage
          message="No pudimos cargar el producto. Revisa tu conexión y vuelve a intentarlo."
          onRetry={productQuery.refetch}
        />
      )}
      {!productQuery.isError && !product && <ProductDetailSkeleton />}
      {product && (
        <>
          <ProductDetails
            product={product}
            stock={stockQuery.currentData}
            hasStockError={stockQuery.isError}
          />
          <BuyBar productId={product.id} availability={availability} />
        </>
      )}
    </Container>
  );
}
