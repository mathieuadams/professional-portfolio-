import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, categoryLabel, categoryTint, initials, years } from '../lib/api';
import { config } from '../lib/config';
import { Failed, Loading } from '../components/Status';

export default function ProjectDetail() {
  const params = useParams();
  const handle = params.handle ?? config.ownerHandle;
  const id = params.id!;
  const navigate = useNavigate();
  const user = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  const q = useQuery({ queryKey: ['project', handle, id], queryFn: () => api.getProject(handle, id) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  const p = q.data;
  return (
    <section>
      <button onClick={() => navigate(-1)} className="min-h-11 text-sm font-medium text-blue-700">← Back</button>
      <div className={`mb-8 mt-2 flex h-80 items-end rounded-3xl p-8 ${p.coverUrl ? '' : categoryTint[p.category]}`} style={p.coverUrl ? { background: `center/cover url(${p.coverUrl})` } : undefined}>
        <h1 className="font-display text-5xl font-bold leading-tight">{p.title}</h1>
      </div>
      <div className="flex flex-wrap gap-10">
        <div className="min-w-0 flex-[999_1_520px]">
          <p className="text-xl text-zinc-700">{p.summary}</p>
          {p.bodyMd && <p className="mt-4 whitespace-pre-line text-zinc-600">{p.bodyMd}</p>}
          <div className="mt-5 flex gap-4">
            {p.links?.live && <a href={p.links.live} className="font-medium text-blue-700">Live site</a>}
            {p.links?.repo && <a href={p.links.repo} className="font-medium text-blue-700">Repository</a>}
          </div>
        </div>
        <aside className="flex flex-[1_1_260px] flex-col gap-4 self-start rounded-2xl border border-zinc-200 bg-white p-5">
          {p.role && <Fact label="Role" value={p.role} />}
          <Fact label="When" value={years(p)} />
          <Fact label="Category" value={categoryLabel[p.category]} />
          <div>
            <p className="mb-1.5 text-xs text-zinc-600">Stack</p>
            <div className="flex flex-wrap gap-1.5">{p.stack.map((t) => <span key={t} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs">{t}</span>)}</div>
          </div>
          {user.data && (
            <Link to={`/u/${handle}`} className="flex items-center gap-2.5 border-t border-zinc-200 pt-3.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold">{initials(user.data.profile.name)}</span>
              <span><span className="block font-semibold">{user.data.profile.name}</span><span className="block text-sm text-zinc-600">View profile</span></span>
            </Link>
          )}
        </aside>
      </div>
    </section>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div><p className="text-xs text-zinc-600">{label}</p><p className="font-semibold">{value}</p></div>
);
