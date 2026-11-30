import { CfnOutput, Duration, Stack, StackProps } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { DEPLOY_ROLE_NAME } from './config';

const GITHUB_OIDC_URL = 'https://token.actions.githubusercontent.com';
const GITHUB_OIDC_HOST = 'token.actions.githubusercontent.com';
const CDK_BOOTSTRAP_QUALIFIER = 'hnb659fds';

export type GithubOidcStackProps = StackProps & {
  githubRepository: string;
  // The start of the token's sub claim, before ":ref:...", as GitHub's OIDC customization reports it.
  githubOidcSubjectPrefix: string;
  // An account holds one provider per URL, so an existing one is reused instead of created.
  existingProviderArn?: string;
};

export class GithubOidcStack extends Stack {
  readonly deployRole: iam.Role;

  constructor(scope: Construct, id: string, props: GithubOidcStackProps) {
    super(scope, id, props);

    const providerArn =
      props.existingProviderArn ??
      new iam.OidcProviderNative(this, 'GithubProvider', {
        url: GITHUB_OIDC_URL,
        clientIds: ['sts.amazonaws.com'],
      }).oidcProviderArn;

    this.deployRole = new iam.Role(this, 'DeployRole', {
      roleName: DEPLOY_ROLE_NAME,
      description: `Deploys Orby from the main branch of ${props.githubRepository}`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(providerArn, {
        StringEquals: {
          [`${GITHUB_OIDC_HOST}:aud`]: 'sts.amazonaws.com',
          [`${GITHUB_OIDC_HOST}:sub`]: `${props.githubOidcSubjectPrefix}:ref:refs/heads/main`,
        },
      }),
    });

    // cdk deploy works through the bootstrap roles; the app stack grants the bucket and the invalidation.
    this.deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: [
          `arn:${this.partition}:iam::${this.account}:role/cdk-${CDK_BOOTSTRAP_QUALIFIER}-*-${this.account}-${this.region}`,
        ],
      }),
    );

    new CfnOutput(this, 'DeployRoleArn', {
      value: this.deployRole.roleArn,
      description: 'GitHub Actions variable AWS_DEPLOY_ROLE_ARN',
    });
  }
}
