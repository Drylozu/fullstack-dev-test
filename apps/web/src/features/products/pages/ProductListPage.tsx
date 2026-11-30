import { Container } from '../../../shared/ui/Container';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { useGetAllStockQuery, useGetProductsQuery } from '../api/productsApi';
import { ProductGrid, ProductGridSkeleton } from '../components/ProductGrid';
import styles from './ProductListPage.module.css';

function ProductListContent() {
  const { data: products, isLoading, isError, refetch } = useGetProductsQuery();
  // Stock changes between visits, so it is always fetched again instead of read from the cache.
  const stockQuery = useGetAllStockQuery(undefined, { refetchOnMountOrArgChange: true });

  if (isLoading) {
    return <ProductGridSkeleton />;
  }
  if (isError || !products) {
    return (
      <ErrorMessage
        message="No pudimos cargar los productos. Revisa tu conexión y vuelve a intentarlo."
        onRetry={refetch}
      />
    );
  }
  return (
    <ProductGrid
      products={products}
      stock={stockQuery.isError ? undefined : stockQuery.currentData}
      isStockLoading={stockQuery.isLoading}
    />
  );
}

export function ProductListPage() {
  return (
    <>
      <header className={styles.header}>
        <Container>
          <p className={styles.storeName}>Orby</p>
          <p className={styles.storeTagline}>Tienda online</p>
        </Container>
      </header>
      <Container as="main" className={styles.main}>
        <h1 className={styles.title}>Productos</h1>
        <ProductListContent />
      </Container>
    </>
  );
}
