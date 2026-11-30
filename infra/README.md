# Orby infrastructure

AWS CDK app (TypeScript) that deploys the Orby store to `us-east-2`. It is an evaluation environment: one task, one small database, and everything is destroyed with the stacks.

## Architecture

```mermaid
flowchart LR
    browser([Browser])
    gateway([Payment gateway])
    gh([GitHub Actions])

    subgraph aws [AWS us-east-2]
        cf[CloudFront<br/>security headers]
        fn[[SPA routing function]]
        s3[(S3 bucket<br/>private, OAC)]

        subgraph vpc [VPC, 2 AZs, no NAT gateway]
            subgraph isolated [Isolated subnets]
                alb[Internal ALB<br/>health: /api/v1/health]
                rds[(RDS PostgreSQL 17<br/>db.t4g.micro)]
            end
            subgraph public [Public subnets]
                ecs[ECS Fargate task<br/>NestJS API, ARM64]
            end
        end

        sm[(Secrets Manager<br/>DATABASE_URL, payment gateway)]
        ecr[(ECR image)]
        role[IAM role<br/>orby-github-deploy]
    end

    browser -- HTTPS --> cf
    browser -- card tokenization --> gateway
    cf -- "default: static files" --> fn --> s3
    cf -- "/api/*: no cache, VPC origin" --> alb
    alb -- port 3000 --> ecs
    ecs -- 5432, TLS --> rds
    ecs -- charges, public IP --> gateway
    gateway -- webhook /api/v1/payment-gateway/events --> cf
    sm -. ECS secrets .-> ecs
    ecr -. image .-> ecs
    gh -- OIDC, main only --> role
```

- **Frontend**: the Vite build lives in a private S3 bucket that only CloudFront reads, through Origin Access Control. A CloudFront Function sends every path without a file extension to `/index.html`, so React Router handles deep links.
- **API**: CloudFront forwards `/api/*` to an internal Application Load Balancer through a VPC origin. It sends every header, query string and body and caches nothing. The load balancer only accepts CloudFront's origin-facing prefix list, and the task only accepts the load balancer.
- **Task network**: the Fargate task runs in a public subnet with a public IP. That's how it reaches the payment gateway, ECR and Secrets Manager without a NAT gateway. Its security group still only lets the load balancer in.
- **Database**: PostgreSQL 17 sits in the isolated subnets with no public access. Only the task's security group can reach it. Its credentials are generated in Secrets Manager. A second secret holds the full `DATABASE_URL` with `sslmode=verify-full`, and the image trusts the RDS certificate bundle.
- **Container start**: the container applies the pending Drizzle migrations (`dist/database/migrate.js`) and then starts the API.

### Stacks

| Stack                      | What it holds                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OrbyGithubOidc`           | GitHub's OIDC provider and the `orby-github-deploy` role. The role can only be assumed from `main` of the repository in the `githubRepository` context value. |
| `OrbyPaymentGatewaySecret` | The payment gateway secret, which you fill by hand. It is its own stack so it exists before the API's first deploy.                                           |
| `Orby`                     | VPC, RDS, ECS, ALB, S3, CloudFront and the permissions the deploy role needs on the bucket and the distribution.                                              |

### CDK context

| Key                       | Where                    | Meaning                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `githubRepository`        | `cdk.json`               | `owner/name` of the repository that may deploy.                                                                                                                                                                                                         |
| `githubOidcSubjectPrefix` | `cdk.json`               | Start of the OIDC `sub` claim GitHub sends for this repo. This repo uses immutable subjects (`repo:<owner>@<owner id>/<name>@<repo id>`); `gh api repos/<owner>/<name>/actions/oidc/customization/sub` shows it. Defaults to `repo:<githubRepository>`. |
| `paymentGatewayBaseUrl`   | `-c` on the command line | The payment gateway API URL. Its origin goes into the CSP `connect-src`. The `Orby` stack is only synthesized when it is set.                                                                                                                           |
| `githubOidcProviderArn`   | `-c`, optional           | ARN of an OIDC provider for GitHub that already exists in the account. An account can only have one per URL.                                                                                                                                            |

### Outputs of `Orby`

`CloudFrontUrl`, `ClusterName`, `ServiceName`, `PaymentGatewaySecretArn`, plus `SiteBucketName` and `DistributionId` for the deploy workflow.

## Estimated cost

On-demand prices in `us-east-2` with almost no traffic. Check the AWS pricing pages before relying on these numbers.

| Resource                                                      | Monthly (USD)        |
| ------------------------------------------------------------- | -------------------- |
| Application Load Balancer (hours plus minimum LCUs)           | ~18                  |
| RDS db.t4g.micro single-AZ plus 20 GB gp3                     | ~14                  |
| Fargate 0.25 vCPU / 0.5 GB ARM64, always on                   | ~7                   |
| Public IPv4 address of the task                               | ~3.6                 |
| Secrets Manager (3 secrets)                                   | ~1.2                 |
| CloudFront, S3, ECR, CloudWatch Logs, Lambda custom resources | < 1                  |
| **Total**                                                     | **~45 (~1.5 a day)** |

The load balancer is the largest item. VPC origins have no extra charge. Destroy the stacks when the evaluation is over.

## First deploy

### Requirements

- Node 24 and `npm ci` run from the repo root.
- Docker running. The API image is built for `linux/arm64`, which is native on Apple silicon.
- AWS CLI v2, with credentials for the target account that can create IAM roles.

Run every command from the repo root. `<ACCOUNT_ID>` is the 12-digit account id, and `<PAYMENT_GATEWAY_BASE_URL>` is the same value as `VITE_PAYMENT_GATEWAY_BASE_URL`.

1. **Bootstrap CDK** (once per account and region):

   ```sh
   npm run cdk -w infra -- bootstrap aws://<ACCOUNT_ID>/us-east-2
   ```

2. **Deploy the OIDC provider and the deploy role.** If the account already has a GitHub OIDC provider, add `-c githubOidcProviderArn=<its ARN>`.

   ```sh
   npm run cdk -w infra -- deploy OrbyGithubOidc
   ```

3. **Create the payment gateway secret:**

   ```sh
   npm run cdk -w infra -- deploy OrbyPaymentGatewaySecret
   ```

4. **Fill the secret.** Write the four values into a JSON file outside the repo, for example `~/payment-gateway.json`, so they never reach the shell history:

   ```json
   {
     "PAYMENT_GATEWAY_BASE_URL": "",
     "PAYMENT_GATEWAY_PRIVATE_KEY": "",
     "PAYMENT_GATEWAY_INTEGRITY_SECRET": "",
     "PAYMENT_GATEWAY_EVENTS_SECRET": ""
   }
   ```

   ```sh
   SECRET_ARN=$(aws cloudformation describe-stacks --region us-east-2 \
     --stack-name OrbyPaymentGatewaySecret \
     --query "Stacks[0].Outputs[?OutputKey=='PaymentGatewaySecretArn'].OutputValue" --output text)
   aws secretsmanager put-secret-value --region us-east-2 \
     --secret-id "$SECRET_ARN" --secret-string file://$HOME/payment-gateway.json
   rm ~/payment-gateway.json
   ```

   CloudFormation never overwrites this value: the template has no value for the secret.

5. **Deploy the app.** This builds and pushes the API image, then creates the database, the service and the distribution. It takes about 15 minutes, mostly RDS and CloudFront.

   ```sh
   npm run cdk -w infra -- deploy Orby -c paymentGatewayBaseUrl=<PAYMENT_GATEWAY_BASE_URL>
   ```

   Commit the `infra/cdk.context.json` this creates (it caches the availability zones), so the CI deploys skip the lookup.

6. **Publish the web app.** The deploy workflow does this on every push to `main`. By hand:

   ```sh
   VITE_PAYMENT_GATEWAY_BASE_URL=<PAYMENT_GATEWAY_BASE_URL> VITE_PAYMENT_GATEWAY_PUBLIC_KEY=<public key> \
     npm run build -w web
   output() {
     aws cloudformation describe-stacks --region us-east-2 --stack-name Orby \
       --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
   }
   BUCKET=$(output SiteBucketName)
   DISTRIBUTION_ID=$(output DistributionId)
   (cd apps/web/dist &&
     aws s3 sync assets "s3://$BUCKET/assets" --cache-control "public, max-age=31536000, immutable" &&
     aws s3 sync . "s3://$BUCKET" --delete --exclude "assets/*" --exclude "index.html" \
       --cache-control "public, max-age=3600" &&
     aws s3 cp index.html "s3://$BUCKET/index.html" --cache-control "no-cache")
   aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "/*"
   ```

7. **Seed the products once**, as a one-off ECS task with the service's image, network and secrets. It uses the `output` helper from step 6:

   ```sh
   CLUSTER=$(output ClusterName)
   SERVICE=$(output ServiceName)
   TASK_DEFINITION=$(aws ecs describe-services --region us-east-2 --cluster "$CLUSTER" \
     --services "$SERVICE" --query 'services[0].taskDefinition' --output text)
   NETWORK=$(aws ecs describe-services --region us-east-2 --cluster "$CLUSTER" \
     --services "$SERVICE" --query 'services[0].networkConfiguration' --output json)
   aws ecs run-task --region us-east-2 --cluster "$CLUSTER" --launch-type FARGATE \
     --task-definition "$TASK_DEFINITION" --network-configuration "$NETWORK" \
     --overrides '{"containerOverrides":[{"name":"api","command":["node","dist/database/seed.js"]}]}'
   ```

   The seed is idempotent, but running it again puts the stock back to the seed values. Its output is in the API's CloudWatch log group under the `api/` prefix.

8. **Point the payment gateway webhook** at `<CloudFrontUrl>/api/v1/payment-gateway/events` in its merchant dashboard.

9. **Set up GitHub Actions** (Settings → Secrets and variables → Actions → Variables):

   | Variable                          | Value                                          |
   | --------------------------------- | ---------------------------------------------- |
   | `AWS_DEPLOY_ROLE_ARN`             | The `DeployRoleArn` output of `OrbyGithubOidc` |
   | `VITE_PAYMENT_GATEWAY_BASE_URL`   | Payment gateway API URL                        |
   | `VITE_PAYMENT_GATEWAY_PUBLIC_KEY` | Payment gateway public key                     |

   No secrets are needed: the workflow gets short-lived AWS credentials through OIDC.

The API answers at `<CloudFrontUrl>/api/v1` and Swagger UI at `<CloudFrontUrl>/api/docs`.

## Continuous deployment

- `.github/workflows/ci.yml` runs on every pull request and every push to `main`. It runs lint, unit tests with coverage for the three workspaces, the API e2e tests against a `postgres:17` service container, the builds and `cdk synth`.
- `.github/workflows/deploy.yml` runs when CI passes for a push to `main`, or by hand from `main`:
  - On an ARM runner, it runs `cdk deploy Orby`, which builds the image.
  - Then it builds the web app and uploads it with `s3 sync`. Hashed assets get `immutable` for a year, `index.html` gets `no-cache` and the other files get one hour.
  - Last, it invalidates CloudFront.

## Useful commands

```sh
npm run synth -w infra -- -c paymentGatewayBaseUrl=https://payment-gateway.example.com   # synthesize every stack
npm run cdk -w infra -- diff Orby -c paymentGatewayBaseUrl=<PAYMENT_GATEWAY_BASE_URL>     # compare with what is deployed
npm run test:cov -w infra                                                                 # assertions on the templates
```

## Destroy everything

```sh
npm run cdk -w infra -- destroy Orby OrbyPaymentGatewaySecret OrbyGithubOidc \
  -c paymentGatewayBaseUrl=<PAYMENT_GATEWAY_BASE_URL>
```

This deletes the database without a final snapshot, empties and deletes the bucket, and deletes the secrets. Some things stay behind, and you can delete them by hand:

- The `CDKToolkit` bootstrap stack, with its staging bucket and the ECR repository that holds the images.
- The log groups of the custom resource Lambdas.
