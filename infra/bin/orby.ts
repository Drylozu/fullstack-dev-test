import { App } from 'aws-cdk-lib';
import { readConfig, REGION } from '../lib/config';
import { GithubOidcStack } from '../lib/github-oidc-stack';
import { OrbyStack } from '../lib/orby-stack';
import { PaymentGatewaySecretStack } from '../lib/payment-gateway-secret-stack';

const app = new App();
const config = readConfig(app);
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: REGION };

new GithubOidcStack(app, 'OrbyGithubOidc', {
  env,
  githubRepository: config.githubRepository,
  githubOidcSubjectPrefix: config.githubOidcSubjectPrefix,
  existingProviderArn: config.githubOidcProviderArn,
});

const paymentGatewaySecretStack = new PaymentGatewaySecretStack(app, 'OrbyPaymentGatewaySecret', {
  env,
});

// Only the app stack needs the payment gateway URL, so the other two deploy without it.
if (config.paymentGatewayOrigin) {
  new OrbyStack(app, 'Orby', {
    env,
    paymentGatewaySecret: paymentGatewaySecretStack.secret,
    paymentGatewayOrigin: config.paymentGatewayOrigin,
  });
} else {
  console.warn('Skipping the Orby stack: pass -c paymentGatewayBaseUrl=<https URL> to include it.');
}
