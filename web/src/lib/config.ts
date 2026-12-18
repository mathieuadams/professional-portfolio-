export interface AppConfig {
  apiUrl?: string;
  userPoolId?: string;
  userPoolClientId?: string;
  cognitoDomain?: string;
  ownerHandle: string;
}

// Build-time values (from .env) are the fallback; /config.json written by the CDK deploy wins.
export const config: AppConfig = {
  apiUrl: import.meta.env.VITE_API_URL || undefined,
  userPoolId: import.meta.env.VITE_USER_POOL_ID || undefined,
  userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID || undefined,
  cognitoDomain: import.meta.env.VITE_COGNITO_DOMAIN || undefined,
  ownerHandle: import.meta.env.VITE_OWNER_HANDLE || 'mathieu',
};

export async function loadConfig() {
  try {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (res.ok && res.headers.get('content-type')?.includes('json')) Object.assign(config, await res.json());
  } catch {
    // No runtime config: local dev.
  }
}

export const isMock = () => !config.apiUrl;
