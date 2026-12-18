import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpJwtAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export interface PortfolioStackProps extends StackProps {
  stage: string;
  domainName?: string;
  certificateArn?: string;
}

export class PortfolioStack extends Stack {
  constructor(scope: Construct, id: string, props: PortfolioStackProps) {
    super(scope, id, props);
    const prod = props.stage === 'prod';
    const keep = prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;

    // ---------- Data ----------
    const table = new dynamodb.TableV2(this, 'Table', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: prod },
      globalSecondaryIndexes: [
        { indexName: 'GSI2', partitionKey: { name: 'GSI2PK', type: dynamodb.AttributeType.STRING }, sortKey: { name: 'GSI2SK', type: dynamodb.AttributeType.STRING } },
      ],
      removalPolicy: keep,
    });

    // ---------- Storage ----------
    const bucketDefaults = {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: keep,
      autoDeleteObjects: !prod,
    };
    const webBucket = new s3.Bucket(this, 'WebBucket', bucketDefaults);
    const mediaBucket = new s3.Bucket(this, 'MediaBucket', {
      ...bucketDefaults,
      cors: [{ allowedMethods: [s3.HttpMethods.PUT], allowedOrigins: ['*'], allowedHeaders: ['*'], maxAge: 3000 }],
    });

    // ---------- CDN ----------
    const certificate = props.certificateArn ? acm.Certificate.fromCertificateArn(this, 'Cert', props.certificateArn) : undefined;
    const distribution = new cloudfront.Distribution(this, 'Cdn', {
      defaultRootObject: 'index.html',
      domainNames: props.domainName && certificate ? [props.domainName, `www.${props.domainName}`] : undefined,
      certificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(webBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      additionalBehaviors: {
        'users/*': {
          origin: origins.S3BucketOrigin.withOriginAccessControl(mediaBucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        },
      },
      // Single-page app: unknown paths serve index.html so React Router can handle them.
      errorResponses: [403, 404].map((httpStatus) => ({ httpStatus, responseHttpStatus: 200, responsePagePath: '/index.html', ttl: Duration.seconds(0) })),
    });
    const siteUrl = props.domainName ? `https://${props.domainName}` : `https://${distribution.distributionDomainName}`;

    // ---------- Auth ----------
    const userPool = new cognito.UserPool(this, 'Users', {
      selfSignUpEnabled: false, // Phase 1: owner only. Flip to true for Phase 2.
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: { minLength: 12 },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: keep,
    });
    const domain = userPool.addDomain('Domain', { cognitoDomain: { domainPrefix: `portfolio-${props.stage}-${this.account}` } });
    const client = userPool.addClient('WebClient', {
      generateSecret: false,
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: [`${siteUrl}/admin`, 'http://localhost:5173/admin'],
        logoutUrls: [`${siteUrl}/`, 'http://localhost:5173/'],
      },
    });

    // ---------- API ----------
    const fn = new NodejsFunction(this, 'ApiFn', {
      entry: path.join(root, 'api/src/handler.ts'),
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName, MEDIA_BUCKET: mediaBucket.bucketName, MEDIA_BASE_URL: siteUrl },
      bundling: { format: OutputFormat.ESM, target: 'node22', minify: true },
    });
    table.grantReadWriteData(fn);
    mediaBucket.grantPut(fn);

    const api = new apigw.HttpApi(this, 'Api', {
      corsPreflight: {
        allowOrigins: [siteUrl, 'http://localhost:5173'],
        allowMethods: [apigw.CorsHttpMethod.ANY],
        allowHeaders: ['authorization', 'content-type'],
      },
    });
    const integration = new HttpLambdaIntegration('ApiIntegration', fn);
    const authorizer = new HttpJwtAuthorizer('Jwt', `https://cognito-idp.${this.region}.amazonaws.com/${userPool.userPoolId}`, { jwtAudience: [client.userPoolClientId] });

    const publicRoutes: Array<[string, apigw.HttpMethod]> = [
      ['/users', apigw.HttpMethod.GET],
      ['/users/{handle}', apigw.HttpMethod.GET],
      ['/users/{handle}/projects/{id}', apigw.HttpMethod.GET],
    ];
    const privateRoutes: Array<[string, apigw.HttpMethod]> = [
      ['/me', apigw.HttpMethod.GET],
      ['/me', apigw.HttpMethod.PUT],
      ['/me/projects', apigw.HttpMethod.POST],
      ['/me/projects/{id}', apigw.HttpMethod.PUT],
      ['/me/projects/{id}', apigw.HttpMethod.DELETE],
      ['/me/uploads', apigw.HttpMethod.POST],
    ];
    for (const [p, m] of publicRoutes) api.addRoutes({ path: p, methods: [m], integration });
    for (const [p, m] of privateRoutes) api.addRoutes({ path: p, methods: [m], integration, authorizer });

    // ---------- Site deploy ----------
    // Runtime config lets one web build work in any stage without rebuilding.
    new s3deploy.BucketDeployment(this, 'DeployWeb', {
      destinationBucket: webBucket,
      sources: [
        s3deploy.Source.asset(path.join(root, 'web/dist')),
        s3deploy.Source.jsonData('config.json', {
          apiUrl: api.apiEndpoint,
          userPoolId: userPool.userPoolId,
          userPoolClientId: client.userPoolClientId,
          cognitoDomain: `${domain.domainName}.auth.${this.region}.amazoncognito.com`,
        }),
      ],
      distribution,
      distributionPaths: ['/*'],
    });

    new CfnOutput(this, 'SiteUrl', { value: siteUrl });
    new CfnOutput(this, 'CloudFrontDomain', { value: distribution.distributionDomainName });
    new CfnOutput(this, 'ApiUrl', { value: api.apiEndpoint });
    new CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new CfnOutput(this, 'UserPoolClientId', { value: client.userPoolClientId });
  }
}
