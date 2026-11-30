import { Duration, Fn, RemovalPolicy, SecretValue } from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';

const DATABASE_NAME = 'orby';
const DATABASE_USER = 'orby';
// The password goes into a URL as is, so its only symbols are the URL-safe -._~ (Secrets Manager
// rejects excluding every symbol, because the generated password must include one).
const URL_UNSAFE_CHARACTERS = ' !"#$%&\'()*+,/:;<=>?@[\\]^`{|}';

export type DatabaseProps = { vpc: ec2.IVpc };

export class Database extends Construct {
  readonly instance: rds.DatabaseInstance;
  readonly urlSecret: secretsmanager.Secret;

  constructor(scope: Construct, id: string, props: DatabaseProps) {
    super(scope, id);

    this.instance = new rds.DatabaseInstance(this, 'Instance', {
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_17 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      publiclyAccessible: false,
      multiAz: false,
      databaseName: DATABASE_NAME,
      credentials: rds.Credentials.fromGeneratedSecret(DATABASE_USER, {
        excludeCharacters: URL_UNSAFE_CHARACTERS,
      }),
      allocatedStorage: 20,
      storageType: rds.StorageType.GP3,
      storageEncrypted: true,
      backupRetention: Duration.days(1),
      deletionProtection: false,
      // Evaluation environment: destroying the stack drops the database without a final snapshot.
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const password = this.instance.secret!.secretValueFromJson('password').unsafeUnwrap();
    this.urlSecret = new secretsmanager.Secret(this, 'UrlSecret', {
      description: 'DATABASE_URL of the Orby API',
      // The template only holds a dynamic reference to the password, which CloudFormation resolves on deploy.
      secretStringValue: SecretValue.unsafePlainText(
        Fn.join('', [
          `postgres://${DATABASE_USER}:`,
          password,
          '@',
          this.instance.dbInstanceEndpointAddress,
          ':',
          this.instance.dbInstanceEndpointPort,
          `/${DATABASE_NAME}?sslmode=verify-full`,
        ]),
      ),
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }
}
