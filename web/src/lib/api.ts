import type { NewProject, Profile, Project, UserPage } from '../types';
import { getToken } from './auth';
import { config, isMock } from './config';
import { mockApi } from './mock';

async function call<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (auth) {
    const token = await getToken();
    if (!token) throw new Error('Not signed in');
    headers.authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${config.apiUrl}${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.status === 204 ? (undefined as T) : res.json();
}

const remoteApi = {
  getUser: (handle: string) => call<UserPage>(`/users/${encodeURIComponent(handle)}`),
  getProject: (handle: string, id: string) => call<Project>(`/users/${encodeURIComponent(handle)}/projects/${id}`),
  listUsers: () => call<Profile[]>('/users'),
  createProject: (_handle: string, input: NewProject) => call<Project>('/me/projects', { method: 'POST', body: JSON.stringify(input) }, true),
  deleteProject: (id: string) => call<void>(`/me/projects/${id}`, { method: 'DELETE' }, true),
};

// Mock data until the deployed site provides an API URL (see lib/config.ts).
const impl = () => (isMock() ? mockApi : remoteApi);
export const api = {
  getUser: (handle: string) => impl().getUser(handle),
  getProject: (handle: string, id: string) => impl().getProject(handle, id),
  listUsers: () => impl().listUsers(),
  createProject: (handle: string, input: NewProject) => impl().createProject(handle, input),
  deleteProject: (id: string) => impl().deleteProject(id),
};

export const years = (p: Pick<Project, 'startDate' | 'endDate'>) => {
  const a = p.startDate.slice(0, 4);
  const b = p.endDate?.slice(0, 4);
  return b && b !== a ? `${a}–${b}` : a;
};

export const categoryLabel: Record<Project['category'], string> = { recent: 'Recent', professional: 'Professional', past: 'Past' };
export const categoryTint: Record<Project['category'], string> = { recent: 'bg-blue-100', professional: 'bg-indigo-100', past: 'bg-stone-100' };
export const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
