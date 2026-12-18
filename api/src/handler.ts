import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const TABLE = process.env.TABLE_NAME!;
const MEDIA_BUCKET = process.env.MEDIA_BUCKET!;
const MEDIA_BASE_URL = process.env.MEDIA_BASE_URL ?? '';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const s3 = new S3Client({});

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;
type Res = APIGatewayProxyResultV2;

const json = (statusCode: number, body?: unknown): Res => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: body === undefined ? '' : JSON.stringify(body),
});
const strip = <T extends Record<string, unknown>>({ PK, SK, GSI2PK, GSI2SK, ...rest }: T) => rest;
const HANDLE_RE = /^[a-z0-9][a-z0-9-]{1,29}$/;
const PROJECT_FIELDS = ['title', 'summary', 'bodyMd', 'category', 'tags', 'stack', 'role', 'startDate', 'endDate', 'coverUrl', 'links', 'featured', 'status'] as const;
const PROFILE_FIELDS = ['name', 'headline', 'bio', 'location', 'skills', 'links', 'avatarUrl', 'public'] as const;

function pick(body: Record<string, unknown>, keys: readonly string[]) {
  return Object.fromEntries(keys.filter((k) => k in body).map((k) => [k, body[k]]));
}

async function userIdForHandle(handle: string) {
  const r = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: `HANDLE#${handle}`, SK: 'HANDLE' } }));
  return r.Item?.userId as string | undefined;
}

async function loadUser(userId: string, includeDrafts: boolean) {
  const r = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'PK = :pk', ExpressionAttributeValues: { ':pk': `USER#${userId}` } }));
  const items = r.Items ?? [];
  const profile = items.find((i) => i.SK === 'PROFILE');
  const projects = items
    .filter((i) => String(i.SK).startsWith('PROJECT#') && (includeDrafts || i.status === 'published'))
    .map(strip)
    .sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
  return profile ? { profile: strip(profile), projects } : undefined;
}

export async function handler(event: Event): Promise<Res> {
  try {
    const route = event.routeKey; // e.g. "GET /users/{handle}"
    const p = event.pathParameters ?? {};
    const body = event.body ? JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body) : {};
    const sub = event.requestContext.authorizer?.jwt?.claims?.sub as string | undefined;

    switch (route) {
      case 'GET /users': {
        const r = await db.send(new QueryCommand({ TableName: TABLE, IndexName: 'GSI2', KeyConditionExpression: 'GSI2PK = :d', ExpressionAttributeValues: { ':d': 'DIRECTORY' } }));
        return json(200, (r.Items ?? []).map(strip));
      }
      case 'GET /users/{handle}': {
        const userId = await userIdForHandle(p.handle!.toLowerCase());
        const user = userId && (await loadUser(userId, false));
        return user ? json(200, user) : json(404, { message: 'Not found' });
      }
      case 'GET /users/{handle}/projects/{id}': {
        const userId = await userIdForHandle(p.handle!.toLowerCase());
        if (!userId) return json(404, { message: 'Not found' });
        const r = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: `USER#${userId}`, SK: `PROJECT#${p.id}` } }));
        return r.Item && r.Item.status === 'published' ? json(200, strip(r.Item)) : json(404, { message: 'Not found' });
      }
    }

    // Everything below requires a Cognito JWT (enforced by the API Gateway authorizer too).
    if (!sub) return json(401, { message: 'Unauthorized' });
    const pk = `USER#${sub}`;

    switch (route) {
      case 'GET /me': {
        const user = await loadUser(sub, true);
        return user ? json(200, user) : json(404, { message: 'Profile not created yet' });
      }
      case 'PUT /me': {
        const existing = (await db.send(new GetCommand({ TableName: TABLE, Key: { PK: pk, SK: 'PROFILE' } }))).Item;
        const handle = existing?.handle ?? String(body.handle ?? '').toLowerCase();
        if (!HANDLE_RE.test(handle)) return json(400, { message: 'handle must be 2-30 chars: a-z, 0-9, -' });
        const fields = pick(body, PROFILE_FIELDS);
        const profile: Record<string, unknown> = { ...existing, ...fields, PK: pk, SK: 'PROFILE', userId: sub, handle, skills: fields.skills ?? existing?.skills ?? [], updatedAt: new Date().toISOString() };
        const listed = profile.public !== false;
        Object.assign(profile, listed ? { GSI2PK: 'DIRECTORY', GSI2SK: String(profile.name ?? handle).toLowerCase() } : { GSI2PK: undefined, GSI2SK: undefined });
        if (existing) {
          await db.send(new PutCommand({ TableName: TABLE, Item: profile }));
        } else {
          // First save also claims the handle; fails if someone else has it.
          await db.send(new TransactWriteCommand({ TransactItems: [
            { Put: { TableName: TABLE, Item: { PK: `HANDLE#${handle}`, SK: 'HANDLE', userId: sub }, ConditionExpression: 'attribute_not_exists(PK)' } },
            { Put: { TableName: TABLE, Item: profile } },
          ] }));
        }
        return json(200, strip(profile));
      }
      case 'POST /me/projects': {
        if (!body.title) return json(400, { message: 'title is required' });
        const projectId = randomUUID();
        const item = { status: 'published', tags: [], stack: [], category: 'recent', ...pick(body, PROJECT_FIELDS), PK: pk, SK: `PROJECT#${projectId}`, projectId, userId: sub, updatedAt: new Date().toISOString() };
        await db.send(new PutCommand({ TableName: TABLE, Item: item }));
        return json(201, strip(item));
      }
      case 'PUT /me/projects/{id}': {
        const key = { PK: pk, SK: `PROJECT#${p.id}` };
        const existing = (await db.send(new GetCommand({ TableName: TABLE, Key: key }))).Item;
        if (!existing) return json(404, { message: 'Not found' });
        const item = { ...existing, ...pick(body, PROJECT_FIELDS), ...key, updatedAt: new Date().toISOString() };
        await db.send(new PutCommand({ TableName: TABLE, Item: item }));
        return json(200, strip(item));
      }
      case 'DELETE /me/projects/{id}': {
        await db.send(new DeleteCommand({ TableName: TABLE, Key: { PK: pk, SK: `PROJECT#${p.id}` } }));
        return json(204);
      }
      case 'POST /me/uploads': {
        const type = String(body.contentType ?? '');
        if (!/^image\/(png|jpeg|webp|gif)$/.test(type)) return json(400, { message: 'contentType must be png, jpeg, webp or gif' });
        const key = `users/${sub}/${randomUUID()}.${type.split('/')[1]}`;
        const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({ Bucket: MEDIA_BUCKET, Key: key, ContentType: type }), { expiresIn: 300 });
        return json(200, { uploadUrl, key, url: `${MEDIA_BASE_URL}/${key}` });
      }
    }
    return json(404, { message: 'Route not found' });
  } catch (err) {
    if ((err as Error).name === 'TransactionCanceledException') return json(409, { message: 'Handle already taken' });
    console.error(err);
    return json(500, { message: 'Internal error' });
  }
}
