import { Product } from '../../domain/product';
import { ProductRow } from './product.schema';

export const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name,
  description: row.description,
  imageUrl: row.imageUrl,
  priceInCents: row.priceInCents,
  currency: row.currency,
});
