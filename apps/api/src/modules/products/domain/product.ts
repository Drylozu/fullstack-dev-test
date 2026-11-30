export type Product = Readonly<{
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceInCents: number;
  currency: 'COP';
}>;
