const DEFAULT_API_BASE_URL = '/api/v1';

function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing ${name}. Set it in apps/web/.env.local; see apps/web/.env.example.`);
  }
  return value;
}

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  paymentGatewayBaseUrl: requireEnv(
    'VITE_PAYMENT_GATEWAY_BASE_URL',
    import.meta.env.VITE_PAYMENT_GATEWAY_BASE_URL,
  ),
  paymentGatewayPublicKey: requireEnv(
    'VITE_PAYMENT_GATEWAY_PUBLIC_KEY',
    import.meta.env.VITE_PAYMENT_GATEWAY_PUBLIC_KEY,
  ),
};
