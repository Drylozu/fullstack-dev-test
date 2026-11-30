export type StockNotFound = { readonly type: 'STOCK_NOT_FOUND'; readonly productId: string };
export type OutOfStock = { readonly type: 'OUT_OF_STOCK'; readonly productId: string };
export type InvalidQuantity = {
  readonly type: 'INVALID_QUANTITY';
  readonly productId: string;
  readonly requestedQuantity: number;
};

export const stockNotFound = (productId: string): StockNotFound => ({
  type: 'STOCK_NOT_FOUND',
  productId,
});

export const outOfStock = (productId: string): OutOfStock => ({
  type: 'OUT_OF_STOCK',
  productId,
});

export const invalidQuantity = (productId: string, requestedQuantity: number): InvalidQuantity => ({
  type: 'INVALID_QUANTITY',
  productId,
  requestedQuantity,
});
