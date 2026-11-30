import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { ApiService } from './api-service';
import { DEPLOY_ROLE_NAME } from './config';
import { Database } from './database';
import { Frontend } from './frontend';

export type OrbyStackProps = StackProps & {
  paymentGatewaySecret: secretsmanager.ISecret;
  paymentGatewayOrigin: string;
};

export class OrbyStack extends Stack {
  constructor(scope: Construct, id: string, props: OrbyStackProps) {
    super(scope, id, props);

    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        { name: 'public', subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
        { name: 'isolated', subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
    });

    const database = new Database(this, 'Database', { vpc });

    const api = new ApiService(this, 'Api', {
      vpc,
      databaseUrlSecret: database.urlSecret,
      paymentGatewaySecret: props.paymentGatewaySecret,
    });
    database.instance.connections.allowDefaultPortFrom(api.service, 'Orby API');

    const frontend = new Frontend(this, 'Frontend', {
      apiLoadBalancer: api.loadBalancer,
      paymentGatewayOrigin: props.paymentGatewayOrigin,
    });

    // Imported by name: the role lives in the OIDC stack, which is deployed before this one.
    const deployRole = iam.Role.fromRoleName(this, 'GithubDeployRole', DEPLOY_ROLE_NAME);
    frontend.bucket.grantReadWrite(deployRole);
    frontend.distribution.grantCreateInvalidation(deployRole);

    new CfnOutput(this, 'CloudFrontUrl', {
      value: `https://${frontend.distribution.distributionDomainName}`,
    });
    new CfnOutput(this, 'ClusterName', { value: api.cluster.clusterName });
    new CfnOutput(this, 'ServiceName', { value: api.service.serviceName });
    new CfnOutput(this, 'PaymentGatewaySecretArn', {
      value: props.paymentGatewaySecret.secretArn,
    });
    new CfnOutput(this, 'SiteBucketName', { value: frontend.bucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: frontend.distribution.distributionId });
  }
}
