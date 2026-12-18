# Professional portfolio

Serverless portfolio and showcase site on AWS. Phase 1 is a single-owner portfolio; Phase 2 opens it to other users.

| Folder | What |
| --- | --- |
| `web/` | React + TypeScript + Vite + Tailwind single-page app |
| `api/` | One Lambda handler (Node.js 22) behind API Gateway HTTP API, data in DynamoDB |
| `infra/` | AWS CDK stack: S3 + CloudFront, Cognito, API Gateway, Lambda, DynamoDB |

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173, uses sample data in the browser
```

With no API configured the site runs on mock data stored in `localStorage`, so the admin page can add and remove projects without AWS.

## Deploy to AWS

Prerequisites: an AWS account, AWS CLI credentials (`aws configure`), and a one-time `npx cdk bootstrap` in the target account and region.

```bash
npm install
npm run build -w web
cd infra
npx cdk deploy -c stage=dev
```

The deploy prints `SiteUrl`, `ApiUrl`, `UserPoolId` and `UserPoolClientId`, and writes `config.json` next to the site so the web app finds the API and Cognito without a rebuild.

Then create your owner login (self sign-up is off in Phase 1):

```bash
aws cognito-idp admin-create-user --user-pool-id <UserPoolId> --username you@example.com
```

Sign in at `<SiteUrl>/admin`. Create your profile with `PUT /me` (`{"handle":"mathieu","name":"...","headline":"..."}`) — a profile editor in the admin page is next on the list.

### Custom domain

Request an ACM certificate in **us-east-1** for `example.com` and `www.example.com`, then:

```bash
npx cdk deploy -c stage=prod -c domainName=example.com -c certificateArn=arn:aws:acm:us-east-1:...
```

Point the domain's DNS (CNAME / ALIAS) at the `CloudFrontDomain` output.

## API

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/users` | Public: directory of public profiles |
| GET | `/users/{handle}` | Public: profile + published projects |
| GET | `/users/{handle}/projects/{id}` | Public |
| GET / PUT | `/me` | Cognito JWT |
| POST | `/me/projects` | Cognito JWT |
| PUT / DELETE | `/me/projects/{id}` | Cognito JWT |
| POST | `/me/uploads` | Cognito JWT: presigned S3 URL for an image |

Write routes take the user id from the JWT `sub` claim, never from the request body.

## Data model (single DynamoDB table)

| Item | PK | SK |
| --- | --- | --- |
| Profile | `USER#<userId>` | `PROFILE` (+ `GSI2PK=DIRECTORY` when public) |
| Project | `USER#<userId>` | `PROJECT#<projectId>` |
| Handle claim | `HANDLE#<handle>` | `HANDLE` |
