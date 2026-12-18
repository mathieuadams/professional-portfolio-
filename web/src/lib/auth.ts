import { Amplify } from 'aws-amplify';
import { fetchAuthSession, signInWithRedirect, signOut } from 'aws-amplify/auth';
import { config, isMock } from './config';

export function configureAuth() {
  if (isMock() || !config.userPoolId || !config.userPoolClientId || !config.cognitoDomain) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: config.userPoolId,
        userPoolClientId: config.userPoolClientId,
        loginWith: {
          oauth: {
            domain: config.cognitoDomain,
            scopes: ['openid', 'email', 'profile'],
            redirectSignIn: [`${window.location.origin}/admin`],
            redirectSignOut: [`${window.location.origin}/`],
            responseType: 'code',
          },
        },
      },
    },
  });
}

export async function getToken(): Promise<string | undefined> {
  if (isMock()) return 'mock';
  const session = await fetchAuthSession();
  return session.tokens?.idToken?.toString();
}

export const login = () => (isMock() ? Promise.resolve() : signInWithRedirect());
export const logout = () => (isMock() ? Promise.resolve() : signOut());
