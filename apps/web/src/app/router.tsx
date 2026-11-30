import { Route, Routes } from 'react-router';
import { PaymentResultPage } from '../features/checkout/pages/PaymentResultPage';
import { ProductDetailPage } from '../features/products/pages/ProductDetailPage';
import { ProductListPage } from '../features/products/pages/ProductListPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<ProductListPage />} />
      <Route path="/products/:productId" element={<ProductDetailPage />} />
      <Route path="/checkout/result/:transactionId" element={<PaymentResultPage />} />
    </Routes>
  );
}
