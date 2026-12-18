import { Link, NavLink, Outlet } from 'react-router-dom';

const nav = [
  ['/', 'Home'],
  ['/projects', 'Projects'],
  ['/timeline', 'Timeline'],
  ['/people', 'People'],
  ['/admin', 'Admin'],
] as const;

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <Link to="/" className="py-2 font-display text-xl font-bold text-zinc-900">
            showcase<span className="text-accent">.</span>
          </Link>
          <nav className="flex flex-wrap gap-1">
            {nav.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${isActive ? 'bg-zinc-900 text-white' : 'text-zinc-700 hover:bg-zinc-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <Outlet />
      </main>
    </div>
  );
}
