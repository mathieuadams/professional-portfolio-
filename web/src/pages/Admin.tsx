import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Category } from '../types';
import { api, categoryLabel, categoryTint, years } from '../lib/api';
import { getToken, login, logout } from '../lib/auth';
import { isMock } from '../lib/config';
import { Failed, Loading } from '../components/Status';

export default function Admin({ handle }: { handle: string }) {
  const qc = useQueryClient();
  const session = useQuery({ queryKey: ['session'], queryFn: () => getToken().catch(() => undefined) });
  const q = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['user', handle] });
  const remove = useMutation({ mutationFn: (id: string) => api.deleteProject(id), onSuccess: refresh });
  const add = useMutation({
    mutationFn: (f: Form) => api.createProject(handle, {
      title: f.title, summary: f.summary, category: f.category, startDate: `${f.year}-01`,
      stack: f.stack.split(',').map((s) => s.trim()).filter(Boolean), tags: [], status: 'published',
    }),
    onSuccess: () => { refresh(); setForm(empty); },
  });
  const [form, setForm] = useState<Form>(empty);

  if (session.isPending) return <Loading />;
  if (!session.data) {
    return (
      <section className="max-w-md">
        <h1 className="font-display text-4xl font-bold">Admin</h1>
        <p className="mb-5 mt-2 text-zinc-600">Sign in to manage your projects.</p>
        <button onClick={login} className="min-h-11 rounded-lg bg-zinc-900 px-5 font-medium text-white">Sign in</button>
      </section>
    );
  }
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;

  const submit = (e: FormEvent) => { e.preventDefault(); if (form.title.trim()) add.mutate(form); };
  const field = 'min-h-11 rounded-lg border border-zinc-300 px-3';

  return (
    <section className="flex flex-wrap gap-8">
      <div className="min-w-0 flex-[999_1_520px]">
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-display text-4xl font-bold">Manage projects</h1>
          {!isMock() && <button onClick={logout} className="min-h-11 text-sm font-medium text-zinc-600">Sign out</button>}
        </div>
        <p className="mb-6 mt-1.5 text-zinc-600">{isMock() ? 'Mock mode: changes are saved in this browser only.' : `Signed in as ${q.data.profile.name}.`}</p>
        <ul className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          {q.data.projects.map((p) => (
            <li key={p.projectId} className="flex items-center gap-4 border-b border-zinc-100 px-4.5 py-3.5 last:border-0">
              <span className={`size-11 flex-none rounded-lg ${categoryTint[p.category]}`} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.title}</p>
                <p className="text-sm text-zinc-600">{categoryLabel[p.category]} · {years(p)}</p>
              </div>
              <button onClick={() => remove.mutate(p.projectId)} disabled={remove.isPending} className="min-h-10 rounded-lg border border-red-200 bg-red-50 px-3.5 text-sm text-red-700">Remove</button>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={submit} className="flex flex-[1_1_300px] flex-col gap-3.5 self-start rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="text-xl font-semibold">Add a project</h2>
        <label className="flex flex-col gap-1 text-sm font-medium">Title
          <input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Summary
          <textarea className="rounded-lg border border-zinc-300 px-3 py-2.5" rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Tech stack (comma separated)
          <input className={field} value={form.stack} onChange={(e) => setForm({ ...form, stack: e.target.value })} />
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm font-medium">Category
            <select className={`${field} bg-white`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              <option value="recent">Recent</option><option value="professional">Professional</option><option value="past">Past</option>
            </select>
          </label>
          <label className="flex w-28 flex-col gap-1 text-sm font-medium">Year
            <input className={field} inputMode="numeric" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          </label>
        </div>
        <button type="submit" disabled={add.isPending} className="min-h-11 rounded-lg bg-accent font-semibold text-white">Add project</button>
        {add.isError && <p className="text-sm text-red-700">{String(add.error)}</p>}
      </form>
    </section>
  );
}

type Form = { title: string; summary: string; stack: string; category: Category; year: string };
const empty: Form = { title: '', summary: '', stack: '', category: 'recent', year: String(new Date().getFullYear()) };
