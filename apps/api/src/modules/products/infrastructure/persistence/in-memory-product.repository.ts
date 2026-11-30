import { ProductRepository } from '../../domain/product.repository';
import { Product } from '../../domain/product';

export class InMemoryProductRepository extends ProductRepository {
  constructor(private readonly products: readonly Product[] = []) {
    super();
  }

  async findAll(): Promise<Product[]> {
    return [...this.products];
  }

  async findById(productId: string): Promise<Product | null> {
    const product = this.products.find((product) => product.id === productId);
    return product ?? null;
  }
}
