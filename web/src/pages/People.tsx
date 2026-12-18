import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, initials } from '../lib/api';
import { Failed, Loading } from '../components/Status';

export default function People() {
  const q = useQuery({ queryKey: ['users'], queryFn: () => api.listUsers() });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  return (
    <section>
      <h1 className="font-display text-4xl font-bold">People</h1>
      <p className="mb-7 mt-1.5 text-zinc-600">Browse professionals and their work.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5">
        {q.data.map((u) => (
          <Link key={u.userId} to={`/u/${u.handle}`} className="rounded-2xl border border-zinc-200 bg-white p-6 hover:border-zinc-400">
            <span className="flex size-16 items-center justify-center rounded-full bg-blue-100 font-display text-xl font-semibold">{initials(u.name)}</span>
            <span className="mt-3.5 block text-lg font-semibold">{u.name}</span>
            <span className="block text-zinc-600">{u.headline}</span>
            {u.location && <span className="mt-2.5 block text-sm text-zinc-600">{u.location}</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}
