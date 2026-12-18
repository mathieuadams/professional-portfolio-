export type Category = 'recent' | 'professional' | 'past';

export interface Profile {
  userId: string;
  handle: string;
  name: string;
  headline: string;
  bio: string;
  location?: string;
  skills: string[];
  links?: { github?: string; linkedin?: string; email?: string; resume?: string };
  avatarUrl?: string;
}

export interface Project {
  projectId: string;
  userId: string;
  title: string;
  summary: string;
  bodyMd?: string;
  category: Category;
  tags: string[];
  stack: string[];
  role?: string;
  startDate: string; // YYYY-MM
  endDate?: string;
  coverUrl?: string;
  links?: { live?: string; repo?: string };
  featured?: boolean;
  status: 'draft' | 'published';
}

export type NewProject = Omit<Project, 'projectId' | 'userId'>;

export interface UserPage {
  profile: Profile;
  projects: Project[];
}
