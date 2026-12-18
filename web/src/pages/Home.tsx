import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import ProfileHeader from '../components/ProfileHeader';
import ProjectGrid from '../components/ProjectGrid';
import { Failed, Loading } from '../components/Status';

export default function Home({ handle }: { handle: string }) {
  const q = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  return (
    <>
      <ProfileHeader profile={q.data.profile} />
      <ProjectGrid projects={q.data.projects} title="Projects" linkBase="/projects" />
    </>
  );
}
