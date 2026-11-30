import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../../config/environment';
import { CustomersModule } from '../customers/customers.module';
import { DeliveriesModule } from '../deliveries/deliveries.module';
import { ProductsModule } from '../products/products.module';
import { StockModule } from '../stock/stock.module';
import { CreateTransactionUseCase } from './application/create-transaction.use-case';
import { GetTransactionUseCase } from './application/get-transaction.use-case';
import { HandlePaymentEventUseCase } from './application/handle-payment-event.use-case';
import { QuoteCheckoutUseCase } from './application/quote-checkout.use-case';
import { SettleTransactionUseCase } from './application/settle-transaction.use-case';
import { PaymentEventVerifier } from './domain/payment-event';
import { PaymentGateway } from './domain/payment-gateway';
import { TransactionRepository } from './domain/transaction.repository';
import { CheckoutController } from './infrastructure/http/checkout.controller';
import { PaymentEventsController } from './infrastructure/http/payment-events.controller';
import { TransactionsController } from './infrastructure/http/transactions.controller';
import { ChecksumPaymentEventVerifier } from './infrastructure/payment-gateway/checksum-payment-event-verifier';
import { HttpPaymentGateway } from './infrastructure/payment-gateway/http-payment-gateway';
import { DrizzleTransactionRepository } from './infrastructure/persistence/drizzle-transaction.repository';

type Config = ConfigService<Environment, true>;

@Module({
  imports: [ProductsModule, StockModule, CustomersModule, DeliveriesModule],
  controllers: [CheckoutController, TransactionsController, PaymentEventsController],
  providers: [
    { provide: TransactionRepository, useClass: DrizzleTransactionRepository },
    {
      provide: PaymentGateway,
      inject: [ConfigService],
      useFactory: (config: Config) =>
        new HttpPaymentGateway({
          baseUrl: config.get('PAYMENT_GATEWAY_BASE_URL', { infer: true }),
          privateKey: config.get('PAYMENT_GATEWAY_PRIVATE_KEY', { infer: true }),
          integritySecret: config.get('PAYMENT_GATEWAY_INTEGRITY_SECRET', { infer: true }),
        }),
    },
    {
      provide: PaymentEventVerifier,
      inject: [ConfigService],
      useFactory: (config: Config) =>
        new ChecksumPaymentEventVerifier(
          config.get('PAYMENT_GATEWAY_EVENTS_SECRET', { infer: true }),
        ),
    },
    QuoteCheckoutUseCase,
    CreateTransactionUseCase,
    SettleTransactionUseCase,
    GetTransactionUseCase,
    HandlePaymentEventUseCase,
  ],
})
export class TransactionsModule {}
