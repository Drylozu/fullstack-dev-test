import { App } from 'aws-cdk-lib';
import { readConfig, toHttpsOrigin } from '../lib/config';

describe('toHttpsOrigin', () => {
  it('should keep only the origin of the URL', () => {
    expect(toHttpsOrigin('https://gateway.example.com/v1/')).toBe('https://gateway.example.com');
  });

  it('should leave a missing URL missing', () => {
    expect(toHttpsOrigin(undefined)).toBeUndefined();
  });

  it.each(['http://gateway.example.com', 'not a url'])('should reject %p', (url) => {
    expect(() => toHttpsOrigin(url)).toThrow('paymentGatewayBaseUrl must be an https URL');
  });
});

describe('readConfig', () => {
  it('should read the context values', () => {
    const app = new App({
      context: {
        githubRepository: 'owner/repo',
        githubOidcProviderArn: ' ',
        paymentGatewayBaseUrl: 'https://gateway.example.com/v1',
      },
    });

    expect(readConfig(app)).toEqual({
      githubRepository: 'owner/repo',
      githubOidcProviderArn: undefined,
      paymentGatewayOrigin: 'https://gateway.example.com',
    });
  });

  it('should fail without the GitHub repository', () => {
    expect(() => readConfig(new App())).toThrow(
      'The CDK context value "githubRepository" is required',
    );
  });
});
