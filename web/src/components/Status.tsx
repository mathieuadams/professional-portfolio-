export const Loading = () => <p className="text-zinc-600">Loading…</p>;
export const Failed = ({ error }: { error: unknown }) => <p className="text-red-700">Could not load: {String(error)}</p>;
