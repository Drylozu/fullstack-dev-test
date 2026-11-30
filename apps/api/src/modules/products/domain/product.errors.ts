export type ProductNotFound = { readonly type: 'PRODUCT_NOT_FOUND'; readonly productId: string };

export const productNotFound = (productId: string): ProductNotFound => ({
  type: 'PRODUCT_NOT_FOUND',
  productId,
});
