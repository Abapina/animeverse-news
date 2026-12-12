import { useMemo, useState } from 'react';
import ShowRow from './ShowRow.jsx';
import { dayLabel, timeAgo } from '../lib/time.js';

const WEEK_S = 7 * 86400;

export default function Schedule({ schedule, follows, onToggle }) {
  const { data, error, loading } = schedule;
  const [query, setQuery] = useState('');

  const days = useMemo(() => {
    if (!data) return [];
    const now = Date.now() / 1000;
    const q = query.trim().toLowerCase();
    const upcoming = data.shows
      .filter((s) => s.next && s.next.airingAt > now - 3600 && s.next.airingAt < now + WEEK_S)
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.romaji.toLowerCase().includes(q))
      .sort((a, b) => a.next.airingAt - b.next.airingAt);
    const groups = new Map();
    for (const s of upcoming) {
      const label = dayLabel(s.next.airingAt);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(s);
    }
    return [...groups.entries()];
  }, [data, query]);

  return (
    <section>
      <p className="mb-4 text-sm text-slate-400">
        {data
          ? `Episodes airing in the next 7 days, in your local time. Updated ${timeAgo(data.fetchedAt)}.`
          : loading
            ? 'Loading this week’s schedule…'
            : ''}
      </p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find a show (e.g. Frieren, One Piece)…"
        className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
      />
      {error && <p className="mb-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-200">Couldn’t load the schedule: {error}</p>}

      {days.map(([label, shows]) => (
        <div key={label} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-rose-300">{label}</h2>
          <div className="flex flex-col gap-2">
            {shows.map((s) => (
              <ShowRow key={s.id} show={s} followed={!!follows[s.id]} onToggle={onToggle} />
            ))}
          </div>
        </div>
      ))}
      {data && days.length === 0 && <p className="text-center text-slate-500">No episodes match.</p>}
      <p className="mt-10 text-center text-xs text-slate-500">Schedule data from AniList.</p>
    </section>
  );
}
