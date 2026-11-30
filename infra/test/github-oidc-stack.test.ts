import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { GithubOidcStack } from '../lib/github-oidc-stack';

const env = { account: '123456789012', region: 'us-east-2' };
const repository = {
  githubRepository: 'owner/repo',
  githubOidcSubjectPrefix: 'repo:owner@111/repo@222',
};

describe('GithubOidcStack', () => {
  it('should let only the main branch of the repository assume the deploy role', () => {
    const stack = new GithubOidcStack(new App(), 'Oidc', { env, ...repository });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::IAM::OIDCProvider', 1);
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'orby-github-deploy',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub':
                  'repo:owner@111/repo@222:ref:refs/heads/main',
              },
            },
          },
        ],
      },
    });
  });

  it('should only allow assuming the CDK bootstrap roles', () => {
    const stack = new GithubOidcStack(new App(), 'Oidc', { env, ...repository });
    const policies = Template.fromStack(stack).findResources('AWS::IAM::Policy');
    const statements = Object.values(policies).flatMap(
      (policy) => stack.resolve(policy.Properties.PolicyDocument.Statement) as unknown[],
    );

    expect(statements).toEqual([
      {
        Action: 'sts:AssumeRole',
        Effect: 'Allow',
        Resource: {
          'Fn::Join': [
            '',
            [
              'arn:',
              { Ref: 'AWS::Partition' },
              ':iam::123456789012:role/cdk-hnb659fds-*-123456789012-us-east-2',
            ],
          ],
        },
      },
    ]);
  });

  it('should reuse an existing OIDC provider', () => {
    const existingProviderArn =
      'arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com';
    const stack = new GithubOidcStack(new App(), 'Oidc', {
      env,
      ...repository,
      existingProviderArn,
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::IAM::OIDCProvider', 0);
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [{ Principal: { Federated: existingProviderArn } }],
      },
    });
  });
});
