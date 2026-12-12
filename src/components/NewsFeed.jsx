import { useCallback, useMemo, useRef, useState } from 'react';
import { useJson } from '../lib/useJson.js';
import { popUp } from '../lib/notify.js';
import { timeAgo } from '../lib/time.js';

const REFRESH_MS = 5 * 60 * 1000; // check for news every 5 minutes
const SEEN_KEY = 'animeverse.seenIds';

function loadSeen() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function announce(fresh) {
  if (fresh.length <= 3) {
    for (const it of fresh) popUp(it.title, { body: it.sourceName, icon: it.image, link: it.link, tag: it.id });
  } else {
    popUp(`${fresh.length} new anime news stories`, { body: fresh.slice(0, 3).map((i) => `• ${i.title}`).join('\n') });
  }
}

function NewsCard({ item, isNew }) {
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-rose-500/60 hover:bg-slate-900"
    >
      {item.image && (
        <img
          src={item.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => (e.currentTarget.style.display = 'none')}
          className="hidden h-24 w-36 shrink-0 rounded-lg object-cover sm:block"
        />
      )}
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          {isNew && <span className="rounded bg-rose-500 px-1.5 py-0.5 font-semibold text-white">NEW</span>}
          <span className="font-medium text-rose-300">{item.sourceName}</span>
          <span>·</span>
          <time dateTime={item.date} title={item.date ? new Date(item.date).toLocaleString() : ''}>
            {timeAgo(item.date)}
          </time>
        </div>
        <h2 className="font-semibold leading-snug text-slate-100 group-hover:text-rose-200">{item.title}</h2>
        {item.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{item.summary}</p>}
      </div>
    </a>
  );
}

export default function NewsFeed() {
  const [newIds, setNewIds] = useState(new Set());
  const known = useRef(null); // ids already shown in this tab
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');

  const onData = useCallback((json) => {
    const ids = json.items.map((i) => i.id);
    if (known.current === null) {
      // First load: highlight what arrived since your last visit (no pop-ups for those).
      const seen = loadSeen();
      setNewIds(seen.size ? new Set(ids.filter((id) => !seen.has(id))) : new Set());
      known.current = new Set(ids);
    } else {
      const fresh = json.items.filter((i) => !known.current.has(i.id));
      if (fresh.length) {
        fresh.forEach((i) => known.current.add(i.id));
        setNewIds((prev) => new Set([...prev, ...fresh.map((i) => i.id)]));
        announce(fresh);
      }
    }
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  }, []);

  const { data, error, loading, reload } = useJson('/api/news', REFRESH_MS, onData);

  const items = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.items.filter(
      (i) =>
        (source === 'all' || i.source === source) &&
        (!q || i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q)),
    );
  }, [data, source, query]);

  const failed = data?.sources.filter((s) => !s.ok) ?? [];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
        <span>{data ? `Updated ${timeAgo(data.fetchedAt)} · checks again every 5 minutes` : 'Loading the latest news…'}</span>
        <button onClick={reload} disabled={loading} className="rounded-full bg-slate-800 px-3 py-1 text-slate-200 hover:bg-slate-700 disabled:opacity-50">
          {loading ? 'Refreshing…' : '↻ Refresh'}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {[{ id: 'all', name: 'All sources' }, ...(data?.sources ?? [])].map((s) => (
          <button
            key={s.id}
            onClick={() => setSource(s.id)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              source === s.id ? 'border-rose-400 bg-rose-500/20 text-rose-200' : 'border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search headlines (e.g. One Piece, season 2, trailer)…"
        className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
      />

      {error && <p className="mb-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-200">Couldn’t load news: {error}</p>}
      {failed.length > 0 && <p className="mb-4 text-xs text-amber-300/80">Not reachable right now: {failed.map((s) => s.name).join(', ')}</p>}

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <NewsCard key={item.id} item={item} isNew={newIds.has(item.id)} />
        ))}
        {data && items.length === 0 && <p className="text-center text-slate-500">No stories match.</p>}
      </div>

      <p className="mt-10 text-center text-xs text-slate-500">
        Headlines and links come from each source’s public RSS feed. Click a story to read it on the original site.
      </p>
    </section>
  );
}
