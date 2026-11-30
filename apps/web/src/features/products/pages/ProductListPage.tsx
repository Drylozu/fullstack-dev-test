import { Container } from '../../../shared/ui/Container';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { useGetProductsQuery } from '../api/productsApi';
import { ProductGrid, ProductGridSkeleton } from '../components/ProductGrid';
import styles from './ProductListPage.module.css';

function ProductListContent() {
  const { data: products, isLoading, isError, refetch } = useGetProductsQuery();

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
  return <ProductGrid products={products} />;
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
