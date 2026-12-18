import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import type { Project } from '../types';
import { api, categoryLabel, years } from '../lib/api';
import { Failed, Loading } from '../components/Status';

export function TimelineList({ projects, linkBase }: { projects: Project[]; linkBase: string }) {
  return (
    <ol className="ml-2 flex flex-col gap-6 border-l-2 border-zinc-200 pl-7">
      {projects.map((p) => (
        <li key={p.projectId} className="relative">
          <span className="absolute -left-[38px] top-1.5 size-4 rounded-full border-[3px] border-stone-50 bg-accent" />
          <p className="text-sm font-semibold text-zinc-600">{years(p)}</p>
          <Link to={`${linkBase}/${p.projectId}`} className="mt-1.5 block max-w-3xl rounded-xl border border-zinc-200 bg-white px-5 py-4 hover:border-zinc-400">
            <span className="block text-lg font-semibold">{p.title}</span>
            <span className="block text-zinc-600">{categoryLabel[p.category]}{p.role ? ` · ${p.role}` : ''}</span>
            <span className="mt-1.5 block text-zinc-700">{p.summary}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function Timeline({ handle }: { handle: string }) {
  const q = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  return (
    <section>
      <h1 className="mb-6 font-display text-4xl font-bold">Timeline</h1>
      <TimelineList projects={q.data.projects} linkBase="/projects" />
    </section>
  );
}
