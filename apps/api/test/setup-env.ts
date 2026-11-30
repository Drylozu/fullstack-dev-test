import { TEST_EVENTS_SECRET } from '../src/modules/transactions/testing/signed-event.helper';

// process.env wins over .env, so the e2e tests never use the real payment gateway settings.
// The base URL points at a closed port in case a test forgets to override PaymentGateway.
process.env.PAYMENT_GATEWAY_BASE_URL = 'http://127.0.0.1:9';
process.env.PAYMENT_GATEWAY_PRIVATE_KEY = 'prv_e2e_key';
process.env.PAYMENT_GATEWAY_INTEGRITY_SECRET = 'e2e_integrity_secret';
process.env.PAYMENT_GATEWAY_EVENTS_SECRET = TEST_EVENTS_SECRET;
