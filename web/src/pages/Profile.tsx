import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import ProfileHeader from '../components/ProfileHeader';
import ProjectGrid from '../components/ProjectGrid';
import { TimelineList } from './Timeline';
import { Failed, Loading } from '../components/Status';

export default function Profile() {
  const handle = useParams().handle!;
  const q = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  const base = `/u/${handle}/projects`;
  return (
    <>
      <ProfileHeader profile={q.data.profile} />
      <ProjectGrid projects={q.data.projects} title="Projects" linkBase={base} />
      <section className="pt-10">
        <h2 className="mb-6 font-display text-3xl font-semibold">Timeline</h2>
        <TimelineList projects={q.data.projects} linkBase={base} />
      </section>
    </>
  );
}
