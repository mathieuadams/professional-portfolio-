import type { NewProject, Profile, Project, UserPage } from '../types';

// Sample data used when VITE_API_URL is not set. Replace with real content via the admin page once deployed.
const seedProfiles: Profile[] = [
  { userId: 'u-mathieu', handle: 'mathieu', name: 'Mathieu Adams', headline: 'Software engineer · cloud and web', location: 'California', bio: 'Sample bio. Replace with a short paragraph about what you build and the kind of work you take on.', skills: ['AWS', 'Serverless', 'React', 'TypeScript', 'DynamoDB'] },
  { userId: 'u-priya', handle: 'priya', name: 'Priya Shah', headline: 'Product designer', location: 'Austin', bio: 'Sample user for the multi-user phase.', skills: ['UX research', 'Figma'] },
  { userId: 'u-leo', handle: 'leo', name: 'Leo Martin', headline: 'Data engineer', location: 'Montreal', bio: 'Sample user for the multi-user phase.', skills: ['Python', 'Spark'] },
];

const p = (projectId: string, userId: string, title: string, category: Project['category'], startDate: string, endDate: string | undefined, role: string, summary: string, stack: string[]): Project =>
  ({ projectId, userId, title, category, startDate, endDate, role, summary, stack, tags: [], status: 'published' });

const seedProjects: Project[] = [
  p('p1', 'u-mathieu', 'Portfolio platform', 'recent', '2026-09', undefined, 'Lead developer', 'Serverless showcase site where professionals publish their projects.', ['React', 'Lambda', 'DynamoDB']),
  p('p2', 'u-mathieu', 'Event ticketing API', 'professional', '2025-03', '2026-02', 'Backend engineer', 'Ticketing and check-in API for live events.', ['Node.js', 'API Gateway', 'Cognito']),
  p('p3', 'u-mathieu', 'Home energy dashboard', 'past', '2024-05', undefined, 'Solo project', 'Dashboard that charts household energy use.', ['React', 'S3']),
  p('p4', 'u-mathieu', 'Field service app', 'professional', '2023-01', '2024-06', 'Full-stack developer', 'Scheduling and job tracking for field technicians.', ['React Native', 'PostgreSQL']),
  p('p5', 'u-priya', 'Banking app redesign', 'professional', '2025-02', undefined, 'Lead designer', 'Simplified onboarding for a mobile bank.', ['Figma']),
  p('p6', 'u-leo', 'Streaming pipeline', 'professional', '2025-06', undefined, 'Data engineer', 'Near real-time sales pipeline.', ['Kafka', 'Spark']),
];

const KEY = 'portfolio-mock-v1';
type Store = { profiles: Profile[]; projects: Project[] };
const load = (): Store => {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : { profiles: seedProfiles, projects: seedProjects };
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const byDate = (a: Project, b: Project) => b.startDate.localeCompare(a.startDate);

export const mockApi = {
  async getUser(handle: string): Promise<UserPage> {
    const s = load();
    const profile = s.profiles.find((x) => x.handle === handle);
    if (!profile) throw new Error('Not found');
    return { profile, projects: s.projects.filter((x) => x.userId === profile.userId).sort(byDate) };
  },
  async getProject(handle: string, id: string): Promise<Project> {
    const { projects } = await mockApi.getUser(handle);
    const found = projects.find((x) => x.projectId === id);
    if (!found) throw new Error('Not found');
    return found;
  },
  async listUsers(): Promise<Profile[]> {
    return load().profiles;
  },
  async createProject(handle: string, input: NewProject): Promise<Project> {
    const s = load();
    const owner = s.profiles.find((x) => x.handle === handle)!;
    const created: Project = { ...input, projectId: crypto.randomUUID(), userId: owner.userId };
    save({ ...s, projects: [...s.projects, created] });
    return created;
  },
  async deleteProject(id: string): Promise<void> {
    const s = load();
    save({ ...s, projects: s.projects.filter((x) => x.projectId !== id) });
  },
};
