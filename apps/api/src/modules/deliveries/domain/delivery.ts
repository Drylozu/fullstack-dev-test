export type Recipient = Readonly<{
  fullName: string;
  phone: string;
  address: string;
  city: string;
  department: string;
}>;

export type DeliveryStatus = 'PENDING_DISPATCH';

export type Delivery = Readonly<{
  id: string;
  transactionId: string;
  productId: string;
  customerId: string;
  recipient: Recipient;
  status: DeliveryStatus;
}>;
