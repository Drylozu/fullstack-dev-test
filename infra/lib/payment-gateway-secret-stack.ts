import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';

export const PAYMENT_GATEWAY_SECRET_KEYS = [
  'PAYMENT_GATEWAY_BASE_URL',
  'PAYMENT_GATEWAY_PRIVATE_KEY',
  'PAYMENT_GATEWAY_INTEGRITY_SECRET',
  'PAYMENT_GATEWAY_EVENTS_SECRET',
] as const;

// Its own stack, so the secret exists and can be filled by hand before the API's first deploy.
export class PaymentGatewaySecretStack extends Stack {
  readonly secret: secretsmanager.Secret;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // No value in the template: CloudFormation never overwrites what is put by hand.
    this.secret = new secretsmanager.Secret(this, 'PaymentGatewaySecret', {
      description: `Payment gateway settings for the Orby API, as JSON with the keys ${PAYMENT_GATEWAY_SECRET_KEYS.join(', ')}`,
    });

    new CfnOutput(this, 'PaymentGatewaySecretArn', { value: this.secret.secretArn });
  }
}
