import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { andThenAsync, err, fromNullable, map, ok, Result } from '../../../shared/result';
import { Customer } from '../../customers/domain/customer';
import { CustomerRepository } from '../../customers/domain/customer.repository';
import { Product } from '../../products/domain/product';
import { productNotFound, ProductNotFound } from '../../products/domain/product.errors';
import { ProductRepository } from '../../products/domain/product.repository';
import { Quantity, validateQuantity } from '../../stock/domain/quantity';
import { InvalidQuantity, outOfStock, OutOfStock } from '../../stock/domain/stock.errors';
import { StockRepository } from '../../stock/domain/stock.repository';
import { PaymentGateway } from '../domain/payment-gateway';
import { quote } from '../domain/pricing';
import {
  CardBrand,
  Installments,
  isFinalStatus,
  pendingTransaction,
  Transaction,
} from '../domain/transaction';
import { TransactionNotFound } from '../domain/transaction.errors';
import { TransactionRepository } from '../domain/transaction.repository';
import { SettleTransactionUseCase } from './settle-transaction.use-case';

export type CreateTransactionInput = Readonly<{
  productId: string;
  quantity: number;
  customer: Readonly<{ fullName: string; email: string; phone: string }>;
  delivery: Readonly<{ address: string; city: string; department: string }>;
  payment: Readonly<{
    cardToken: string;
    installments: Installments;
    cardBrand: CardBrand;
    cardLastFour: string;
    acceptanceToken: string;
    acceptPersonalAuth: string;
  }>;
}>;

export type CreateTransactionError =
  InvalidQuantity | ProductNotFound | OutOfStock | TransactionNotFound;

type Order = Readonly<{ product: Product; quantity: Quantity }>;
type ReservedOrder = Order & Readonly<{ customer: Customer }>;

@Injectable()
export class CreateTransactionUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly customers: CustomerRepository,
    private readonly stock: StockRepository,
    private readonly transactions: TransactionRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly settleTransaction: SettleTransactionUseCase,
  ) {}

  async execute(
    input: CreateTransactionInput,
  ): Promise<Result<Transaction, CreateTransactionError>> {
    const quantity = validateQuantity(input.productId, input.quantity);
    const order = await andThenAsync(quantity, (validQuantity) =>
      this.findOrder(input.productId, validQuantity),
    );
    const reserved = await andThenAsync(order, (found) => this.reserve(found, input.customer));

    return andThenAsync(reserved, (reservedOrder) => this.charge(reservedOrder, input));
  }

  private async findOrder(
    productId: string,
    quantity: Quantity,
  ): Promise<Result<Order, ProductNotFound>> {
    const product = await this.products.findById(productId);
    return map(fromNullable(product, productNotFound(productId)), (found) => ({
      product: found,
      quantity,
    }));
  }

  private async reserve(
    order: Order,
    customer: CreateTransactionInput['customer'],
  ): Promise<Result<ReservedOrder, OutOfStock>> {
    const storedCustomer = await this.customers.upsertByEmail({ id: randomUUID(), ...customer });

    const reserved = await this.stock.reserve(order.product.id, order.quantity);
    if (!reserved) {
      return err(outOfStock(order.product.id));
    }

    return ok({ ...order, customer: storedCustomer });
  }

  private async charge(
    order: ReservedOrder,
    input: CreateTransactionInput,
  ): Promise<Result<Transaction, TransactionNotFound>> {
    const transaction = await this.savePending(order, input);

    const charge = await this.requestCharge(transaction, order, input);
    if (!charge.ok) {
      return this.settleTransaction.settleOrKeepCurrent(transaction.id, 'ERROR');
    }

    // From here on the payment gateway has the charge, so a failure leaves the transaction
    // PENDING for the webhook or the next poll to settle, instead of releasing paid units.
    const { gatewayTransactionId, status } = charge.value;
    await this.transactions.attachGatewayTransactionId(transaction.id, gatewayTransactionId);
    if (isFinalStatus(status)) {
      return this.settleTransaction.settleOrKeepCurrent(
        transaction.id,
        status,
        gatewayTransactionId,
      );
    }

    return ok({ ...transaction, gatewayTransactionId });
  }

  private async requestCharge(
    transaction: Transaction,
    order: ReservedOrder,
    input: CreateTransactionInput,
  ): ReturnType<PaymentGateway['charge']> {
    try {
      return await this.paymentGateway.charge({
        reference: transaction.reference,
        amountInCents: transaction.totalInCents,
        currency: transaction.currency,
        customerEmail: order.customer.email,
        cardToken: input.payment.cardToken,
        installments: input.payment.installments,
        acceptanceToken: input.payment.acceptanceToken,
        acceptPersonalAuth: input.payment.acceptPersonalAuth,
      });
    } catch (error) {
      // The adapter reports gateway failures as a Result, so a throw means nothing was charged.
      await this.settleTransaction.execute(transaction.id, 'ERROR');
      throw error;
    }
  }

  private async savePending(
    order: ReservedOrder,
    input: CreateTransactionInput,
  ): Promise<Transaction> {
    const { product, quantity, customer } = order;
    const transaction = pendingTransaction(
      randomUUID(),
      {
        productId: product.id,
        productName: product.name,
        quantity,
        ...quote(product, quantity),
        installments: input.payment.installments,
        cardBrand: input.payment.cardBrand,
        cardLastFour: input.payment.cardLastFour,
        customerId: customer.id,
        deliveryAddress: {
          fullName: customer.fullName,
          phone: customer.phone,
          ...input.delivery,
        },
      },
      new Date(),
    );

    try {
      await this.transactions.save(transaction);
    } catch (error) {
      // The units were reserved for a transaction that doesn't exist, so they go back.
      await this.stock.release(product.id, quantity);
      throw error;
    }

    return transaction;
  }
}
