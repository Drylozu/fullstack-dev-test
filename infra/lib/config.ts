import { App } from 'aws-cdk-lib';

export const REGION = 'us-east-2';
export const DEPLOY_ROLE_NAME = 'orby-github-deploy';

export type OrbyConfig = {
  githubRepository: string;
  githubOidcProviderArn: string | undefined;
  paymentGatewayOrigin: string | undefined;
};

// The payment gateway URL comes from the command line (-c paymentGatewayBaseUrl=...) so it is never written in the repo.
export function readConfig(app: App): OrbyConfig {
  return {
    githubRepository: requiredContext(app, 'githubRepository'),
    githubOidcProviderArn: optionalContext(app, 'githubOidcProviderArn'),
    paymentGatewayOrigin: toHttpsOrigin(optionalContext(app, 'paymentGatewayBaseUrl')),
  };
}

export function toHttpsOrigin(url: string | undefined): string | undefined {
  if (url === undefined) {
    return undefined;
  }

  if (!URL.canParse(url) || new URL(url).protocol !== 'https:') {
    throw new Error('paymentGatewayBaseUrl must be an https URL');
  }

  return new URL(url).origin;
}

function requiredContext(app: App, key: string): string {
  const value = optionalContext(app, key);
  if (value === undefined) {
    throw new Error(`The CDK context value "${key}" is required`);
  }

  return value;
}

function optionalContext(app: App, key: string): string | undefined {
  const value: unknown = app.node.tryGetContext(key);
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}
