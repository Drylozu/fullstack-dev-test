import { InMemoryCustomerRepository } from '../../customers/infrastructure/persistence/in-memory-customer.repository';
import { InMemoryDeliveryRepository } from '../../deliveries/infrastructure/persistence/in-memory-delivery.repository';
import { Product } from '../../products/domain/product';
import { InMemoryProductRepository } from '../../products/infrastructure/persistence/in-memory-product.repository';
import { aProduct } from '../../products/testing/product.builder';
import { Stock } from '../../stock/domain/stock';
import { InMemoryStockRepository } from '../../stock/infrastructure/persistence/in-memory-stock.repository';
import { aStock } from '../../stock/testing/stock.builder';
import { CreateTransactionUseCase } from '../application/create-transaction.use-case';
import { GetTransactionUseCase } from '../application/get-transaction.use-case';
import { HandlePaymentEventUseCase } from '../application/handle-payment-event.use-case';
import { QuoteCheckoutUseCase } from '../application/quote-checkout.use-case';
import { SettleTransactionUseCase } from '../application/settle-transaction.use-case';
import { Transaction } from '../domain/transaction';
import { ChecksumPaymentEventVerifier } from '../infrastructure/payment-gateway/checksum-payment-event-verifier';
import { FakePaymentGateway } from '../infrastructure/payment-gateway/fake-payment-gateway';
import { InMemoryTransactionRepository } from '../infrastructure/persistence/in-memory-transaction.repository';
import { TEST_EVENTS_SECRET } from './signed-event.helper';

type HarnessOptions = Readonly<{
  products?: Product[];
  stock?: Stock[];
  transactions?: Transaction[];
}>;

// Wires every use case of the checkout to in-memory adapters and the fake payment gateway.
export function aCheckoutHarness({
  products = [aProduct()],
  stock = [aStock({ availableUnits: 10 })],
  transactions = [],
}: HarnessOptions = {}) {
  const productRepository = new InMemoryProductRepository(products);
  const stockRepository = new InMemoryStockRepository(stock);
  const customerRepository = new InMemoryCustomerRepository();
  const deliveryRepository = new InMemoryDeliveryRepository();
  const transactionRepository = new InMemoryTransactionRepository(transactions);
  const paymentGateway = new FakePaymentGateway();
  const settleTransaction = new SettleTransactionUseCase(
    transactionRepository,
    stockRepository,
    deliveryRepository,
  );

  return {
    productRepository,
    stockRepository,
    customerRepository,
    deliveryRepository,
    transactionRepository,
    paymentGateway,
    settleTransaction,
    quoteCheckout: new QuoteCheckoutUseCase(productRepository),
    createTransaction: new CreateTransactionUseCase(
      productRepository,
      customerRepository,
      stockRepository,
      transactionRepository,
      paymentGateway,
      settleTransaction,
    ),
    getTransaction: new GetTransactionUseCase(
      transactionRepository,
      paymentGateway,
      settleTransaction,
    ),
    handlePaymentEvent: new HandlePaymentEventUseCase(
      new ChecksumPaymentEventVerifier(TEST_EVENTS_SECRET),
      transactionRepository,
      settleTransaction,
    ),
    availableUnits: async (productId = aProduct().id): Promise<number | undefined> =>
      (await stockRepository.findByProductId(productId))?.availableUnits,
  };
}

export type CheckoutHarness = ReturnType<typeof aCheckoutHarness>;
