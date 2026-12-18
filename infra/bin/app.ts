import { App } from 'aws-cdk-lib';
import { PortfolioStack } from '../lib/portfolio-stack.js';

const app = new App();
const stage = app.node.tryGetContext('stage') ?? 'dev';

new PortfolioStack(app, `Portfolio-${stage}`, {
  stage,
  // Optional custom domain. The ACM certificate must be in us-east-1 (CloudFront requirement).
  domainName: app.node.tryGetContext('domainName'),
  certificateArn: app.node.tryGetContext('certificateArn'),
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
});
