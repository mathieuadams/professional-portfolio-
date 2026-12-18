import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import ProjectGrid from '../components/ProjectGrid';
import { Failed, Loading } from '../components/Status';

export default function Projects({ handle }: { handle: string }) {
  const q = useQuery({ queryKey: ['user', handle], queryFn: () => api.getUser(handle) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Failed error={q.error} />;
  return <ProjectGrid projects={q.data.projects} title="All projects" linkBase="/projects" />;
}
