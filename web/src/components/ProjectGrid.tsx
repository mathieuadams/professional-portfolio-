import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Project } from '../types';
import { categoryLabel, categoryTint, years } from '../lib/api';

const filters: Array<['all' | Category, string]> = [['all', 'All'], ['recent', 'Recent'], ['professional', 'Professional'], ['past', 'Past']];

export default function ProjectGrid({ projects, title, linkBase }: { projects: Project[]; title: string; linkBase: string }) {
  const [filter, setFilter] = useState<'all' | Category>('all');
  const shown = projects.filter((p) => filter === 'all' || p.category === filter);
  return (
    <section className="pt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-semibold">{title}</h2>
        <div className="flex flex-wrap gap-1.5">
          {filters.map(([f, label]) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`min-h-10 rounded-full border px-3.5 text-sm ${filter === f ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-300 bg-white text-zinc-700'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
        {shown.map((p) => (
          <Link key={p.projectId} to={`${linkBase}/${p.projectId}`} className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400">
            <div className={`flex h-40 flex-none items-end p-4 ${p.coverUrl ? '' : categoryTint[p.category]}`} style={p.coverUrl ? { background: `center/cover url(${p.coverUrl})` } : undefined}>
              {!p.coverUrl && <span className="font-display text-3xl font-bold leading-tight">{p.title}</span>}
            </div>
            <div className="px-4.5 pb-5 pt-4">
              {p.coverUrl && <p className="mb-1 text-lg font-semibold">{p.title}</p>}
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-600">{categoryLabel[p.category]} · {years(p)}</p>
              <p className="mb-3 mt-1.5 text-zinc-700">{p.summary}</p>
              <div className="flex flex-wrap gap-1.5">
                {p.stack.map((t) => <span key={t} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">{t}</span>)}
              </div>
            </div>
          </Link>
        ))}
        {shown.length === 0 && <p className="text-zinc-600">No projects here yet.</p>}
      </div>
    </section>
  );
}
