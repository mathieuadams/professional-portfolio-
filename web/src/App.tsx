import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Timeline from './pages/Timeline';
import People from './pages/People';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import { config } from './lib/config';

export default function App() {
  const owner = config.ownerHandle;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home handle={owner} />} />
        <Route path="projects" element={<Projects handle={owner} />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="timeline" element={<Timeline handle={owner} />} />
        <Route path="people" element={<People />} />
        <Route path="u/:handle" element={<Profile />} />
        <Route path="u/:handle/projects/:id" element={<ProjectDetail />} />
        <Route path="admin" element={<Admin handle={owner} />} />
        <Route path="*" element={<p className="text-zinc-600">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
