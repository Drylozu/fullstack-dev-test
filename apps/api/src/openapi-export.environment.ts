// Placeholders, so the export never reads real settings. Preview mode builds no provider,
// so nothing connects to Postgres or to the payment gateway.
Object.assign(process.env, {
  DATABASE_URL: 'postgres://openapi:openapi@127.0.0.1:9/openapi',
  PAYMENT_GATEWAY_BASE_URL: 'http://127.0.0.1:9',
  PAYMENT_GATEWAY_PRIVATE_KEY: 'openapi',
  PAYMENT_GATEWAY_INTEGRITY_SECRET: 'openapi',
  PAYMENT_GATEWAY_EVENTS_SECRET: 'openapi',
});
