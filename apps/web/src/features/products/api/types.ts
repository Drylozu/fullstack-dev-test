export type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceInCents: number;
  currency: 'COP';
};

export type Stock = {
  productId: string;
  availableUnits: number;
};
