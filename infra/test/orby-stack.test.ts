import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { OrbyStack } from '../lib/orby-stack';
import { PaymentGatewaySecretStack } from '../lib/payment-gateway-secret-stack';

const env = { account: '123456789012', region: 'us-east-2' };

function synthesize(): Template {
  const app = new App();
  const secretStack = new PaymentGatewaySecretStack(app, 'Secret', { env });
  const stack = new OrbyStack(app, 'Orby', {
    env,
    paymentGatewaySecret: secretStack.secret,
    paymentGatewayOrigin: 'https://gateway.example.com',
  });
  return Template.fromStack(stack);
}

describe('OrbyStack', () => {
  const template = synthesize();

  it('should build a VPC with public and isolated subnets and no NAT gateway', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
  });

  it('should keep Postgres 17 private, small and disposable', () => {
    template.hasResource('AWS::RDS::DBInstance', {
      DeletionPolicy: 'Delete',
      Properties: Match.objectLike({
        Engine: 'postgres',
        EngineVersion: Match.stringLikeRegexp('^17'),
        DBInstanceClass: 'db.t4g.micro',
        AllocatedStorage: '20',
        StorageType: 'gp3',
        PubliclyAccessible: false,
        BackupRetentionPeriod: 1,
        DeletionProtection: false,
        StorageEncrypted: true,
      }),
    });
  });

  it('should generate a database password that is safe in a URL and has symbols left', () => {
    const secrets = Object.values(template.findResources('AWS::SecretsManager::Secret'));
    const generated = secrets.find((secret) => secret.Properties.GenerateSecretString);
    const excluded: string = generated?.Properties.GenerateSecretString.ExcludeCharacters;

    for (const unsafe of ['@', ':', '/', '?', '#', '%', '&', '+', ' ']) {
      expect(excluded).toContain(unsafe);
    }
    for (const urlSafeSymbol of ['-', '.', '_', '~']) {
      expect(excluded).not.toContain(urlSafeSymbol);
    }
  });

  it('should only let the API reach the database', () => {
    template.hasResourceProperties('AWS::EC2::SecurityGroupIngress', {
      Description: 'Orby API',
      SourceSecurityGroupId: { 'Fn::GetAtt': [Match.stringLikeRegexp('ApiService'), 'GroupId'] },
    });
  });

  it('should run the API on a small ARM Fargate task with its settings from Secrets Manager', () => {
    template.hasResourceProperties('AWS::ECS::TaskDefinition', {
      Cpu: '256',
      Memory: '512',
      RuntimePlatform: { CpuArchitecture: 'ARM64', OperatingSystemFamily: 'LINUX' },
      ContainerDefinitions: [
        Match.objectLike({
          Name: 'api',
          Secrets: Match.arrayWith([
            Match.objectLike({ Name: 'DATABASE_URL' }),
            Match.objectLike({ Name: 'PAYMENT_GATEWAY_BASE_URL' }),
            Match.objectLike({ Name: 'PAYMENT_GATEWAY_PRIVATE_KEY' }),
            Match.objectLike({ Name: 'PAYMENT_GATEWAY_INTEGRITY_SECRET' }),
            Match.objectLike({ Name: 'PAYMENT_GATEWAY_EVENTS_SECRET' }),
          ]),
        }),
      ],
    });
  });

  it('should place the service in the public subnets with a public IP', () => {
    template.hasResourceProperties('AWS::ECS::Service', {
      NetworkConfiguration: {
        AwsvpcConfiguration: Match.objectLike({ AssignPublicIp: 'ENABLED' }),
      },
      DeploymentConfiguration: Match.objectLike({
        DeploymentCircuitBreaker: { Enable: true, Rollback: true },
      }),
    });
  });

  it('should only accept traffic to the API from the load balancer', () => {
    template.hasResourceProperties('AWS::EC2::SecurityGroupIngress', {
      FromPort: 3000,
      SourceSecurityGroupId: {
        'Fn::GetAtt': [Match.stringLikeRegexp('ApiLoadBalancerSecurityGroup'), 'GroupId'],
      },
    });
  });

  it('should keep the load balancer internal and check the health endpoint', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::LoadBalancer', {
      Scheme: 'internal',
    });
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::TargetGroup', {
      HealthCheckPath: '/api/v1/health',
      Port: 3000,
    });
    template.hasResourceProperties('AWS::EC2::SecurityGroupIngress', {
      FromPort: 80,
      SourcePrefixListId: Match.anyValue(),
    });
  });

  it('should keep the site bucket private', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
    template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
  });

  it('should send /api/* to the load balancer without caching', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        CacheBehaviors: [
          Match.objectLike({
            PathPattern: '/api/*',
            ViewerProtocolPolicy: 'https-only',
            AllowedMethods: Match.arrayWith(['PUT', 'PATCH', 'POST', 'DELETE']),
            // Managed CachingDisabled and AllViewer policies.
            CachePolicyId: '4135ea2d-6df8-44a3-9df3-4b5a84be39ad',
            OriginRequestPolicyId: '216adef6-5c7f-47e4-b989-5492eafa07d3',
          }),
        ],
        CustomErrorResponses: Match.absent(),
      }),
    });
    template.resourceCountIs('AWS::CloudFront::VpcOrigin', 1);
  });

  it('should send the security headers with the payment gateway in connect-src', () => {
    template.hasResourceProperties('AWS::CloudFront::ResponseHeadersPolicy', {
      ResponseHeadersPolicyConfig: Match.objectLike({
        SecurityHeadersConfig: Match.objectLike({
          ContentSecurityPolicy: {
            ContentSecurityPolicy: Match.stringLikeRegexp(
              "connect-src 'self' https://gateway\\.example\\.com;",
            ),
            Override: true,
          },
          StrictTransportSecurity: Match.objectLike({
            AccessControlMaxAgeSec: 31_536_000,
            IncludeSubdomains: true,
          }),
          FrameOptions: { FrameOption: 'DENY', Override: true },
          ReferrerPolicy: { ReferrerPolicy: 'strict-origin-when-cross-origin', Override: true },
          ContentTypeOptions: { Override: true },
        }),
        CustomHeadersConfig: {
          Items: [Match.objectLike({ Header: 'Permissions-Policy' })],
        },
      }),
    });
  });

  it('should export the outputs the deploy needs', () => {
    for (const output of [
      'CloudFrontUrl',
      'ClusterName',
      'ServiceName',
      'PaymentGatewaySecretArn',
      'SiteBucketName',
      'DistributionId',
    ]) {
      template.hasOutput(output, {});
    }
  });
});
