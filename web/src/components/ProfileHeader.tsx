import type { Profile } from '../types';
import { initials } from '../lib/api';

export default function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <section className="flex flex-wrap items-center gap-8 border-b border-zinc-200 pb-10">
      <div className="flex size-28 items-center justify-center rounded-full bg-blue-100 font-display text-4xl font-semibold">
        {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="size-28 rounded-full object-cover" /> : initials(profile.name)}
      </div>
      <div className="min-w-0 flex-[999_1_420px]">
        <p className="text-sm font-medium text-zinc-600">@{profile.handle}{profile.location ? ` · ${profile.location}` : ''}</p>
        <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">{profile.name}</h1>
        <p className="mt-2 text-xl text-zinc-700">{profile.headline}</p>
        <p className="mt-3 max-w-2xl text-zinc-600">{profile.bio}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {profile.skills.map((s) => (
            <span key={s} className="rounded-full bg-zinc-100 px-2.5 py-1 text-sm text-zinc-700">{s}</span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {profile.links?.resume && (
          <a href={profile.links.resume} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-zinc-900 px-5 font-medium text-white">Download resume</a>
        )}
        {profile.links?.email && (
          <a href={`mailto:${profile.links.email}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 px-5 font-medium">Contact</a>
        )}
      </div>
    </section>
  );
}
