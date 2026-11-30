import * as path from 'node:path';
import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Platform } from 'aws-cdk-lib/aws-ecr-assets';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { CloudFrontOriginFacingPrefixList } from './cloudfront-origin-facing-prefix-list';
import { PAYMENT_GATEWAY_SECRET_KEYS } from './payment-gateway-secret-stack';

export const API_CONTAINER_NAME = 'api';
const API_PORT = 3000;
const HEALTH_CHECK_PATH = '/api/v1/health';
const REPO_ROOT = path.join(__dirname, '..', '..');

export type ApiServiceProps = {
  vpc: ec2.IVpc;
  databaseUrlSecret: secretsmanager.ISecret;
  paymentGatewaySecret: secretsmanager.ISecret;
};

export class ApiService extends Construct {
  readonly cluster: ecs.Cluster;
  readonly service: ecs.FargateService;
  readonly loadBalancer: elbv2.ApplicationLoadBalancer;

  constructor(scope: Construct, id: string, props: ApiServiceProps) {
    super(scope, id);

    this.cluster = new ecs.Cluster(this, 'Cluster', { vpc: props.vpc });

    const taskDefinition = new ecs.FargateTaskDefinition(this, 'TaskDefinition', {
      cpu: 256,
      memoryLimitMiB: 512,
      runtimePlatform: {
        cpuArchitecture: ecs.CpuArchitecture.ARM64,
        operatingSystemFamily: ecs.OperatingSystemFamily.LINUX,
      },
    });

    const paymentGatewaySecrets = Object.fromEntries(
      PAYMENT_GATEWAY_SECRET_KEYS.map((key) => [
        key,
        ecs.Secret.fromSecretsManager(props.paymentGatewaySecret, key),
      ]),
    );

    taskDefinition.addContainer('Api', {
      containerName: API_CONTAINER_NAME,
      image: ecs.ContainerImage.fromAsset(REPO_ROOT, {
        file: 'apps/api/Dockerfile',
        platform: Platform.LINUX_ARM64,
      }),
      portMappings: [{ containerPort: API_PORT }],
      environment: { NODE_ENV: 'production', PORT: String(API_PORT) },
      secrets: {
        DATABASE_URL: ecs.Secret.fromSecretsManager(props.databaseUrlSecret),
        ...paymentGatewaySecrets,
      },
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: API_CONTAINER_NAME,
        logGroup: new logs.LogGroup(this, 'Logs', {
          retention: logs.RetentionDays.ONE_WEEK,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      }),
    });

    // Public subnets with a public IP reach the payment gateway, ECR and Secrets Manager without a NAT gateway.
    this.service = new ecs.FargateService(this, 'Service', {
      cluster: this.cluster,
      taskDefinition,
      desiredCount: 1,
      assignPublicIp: true,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      circuitBreaker: { enable: true, rollback: true },
      healthCheckGracePeriod: Duration.seconds(60),
    });

    this.loadBalancer = new elbv2.ApplicationLoadBalancer(this, 'LoadBalancer', {
      vpc: props.vpc,
      internetFacing: false,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
    });

    const listener = this.loadBalancer.addListener('Http', { port: 80, open: false });
    listener.addTargets('Api', {
      port: API_PORT,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targets: [this.service],
      deregistrationDelay: Duration.seconds(30),
      healthCheck: {
        path: HEALTH_CHECK_PATH,
        healthyHttpCodes: '200',
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3,
      },
    });

    const cloudFront = new CloudFrontOriginFacingPrefixList(this, 'CloudFrontOriginFacing');
    this.loadBalancer.connections.allowFrom(
      ec2.Peer.prefixList(cloudFront.prefixListId),
      ec2.Port.tcp(80),
      'CloudFront VPC origin',
    );
  }
}
