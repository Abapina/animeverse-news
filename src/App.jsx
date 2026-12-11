import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const REFRESH_MS = 5 * 60 * 1000; // check for news every 5 minutes
const SEEN_KEY = 'animeverse.seenIds';
const NOTIFY_KEY = 'animeverse.notify';

function timeAgo(iso) {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function loadSeen() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function notify(newItems) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (newItems.length <= 3) {
    for (const it of newItems) {
      const n = new Notification(it.title, { body: it.sourceName, icon: it.image || '/favicon.svg', tag: it.id });
      n.onclick = () => window.open(it.link, '_blank', 'noopener');
    }
  } else {
    new Notification(`${newItems.length} new anime news stories`, {
      body: newItems.slice(0, 3).map((i) => `• ${i.title}`).join('\n'),
      icon: '/favicon.svg',
    });
  }
}

function useNews() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newIds, setNewIds] = useState(new Set());
  const known = useRef(null); // ids we've already shown in this tab

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/news');
      if (!res.ok) throw new Error(`Server answered ${res.status}`);
      const json = await res.json();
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
          if (localStorage.getItem(NOTIFY_KEY) === 'on') notify(fresh);
        }
      }
      localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
      setData(json);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  return { data, error, loading, newIds, reload: load };
}

function NotifyButton() {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [on, setOn] = useState(() => supported && Notification.permission === 'granted' && localStorage.getItem(NOTIFY_KEY) === 'on');

  if (!supported) return null;

  const toggle = async () => {
    if (on) {
      localStorage.setItem(NOTIFY_KEY, 'off');
      setOn(false);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      localStorage.setItem(NOTIFY_KEY, 'on');
      setOn(true);
      new Notification('Animeverse News', { body: "You'll get a pop-up when new stories land (while this tab is open).", icon: '/favicon.svg' });
    } else {
      alert('Notifications are blocked for this site. Allow them in your browser’s site settings to turn them on.');
    }
  };

  return (
    <button
      onClick={toggle}
      className={`rounded-full px-4 py-2 text-sm font-medium transition ${
        on ? 'bg-rose-500 text-white hover:bg-rose-400' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
      }`}
    >
      {on ? '🔔 Notifications on' : '🔕 Turn on notifications'}
    </button>
  );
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

export default function App() {
  const { data, error, loading, newIds, reload } = useNews();
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');
  const [, tick] = useState(0);

  // Re-render every minute so "5m ago" labels stay current.
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60 * 1000);
    return () => clearInterval(t);
  }, []);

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
    <div className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Animeverse <span className="text-rose-400">News</span>
          </h1>
          <p className="text-sm text-slate-400">
            {data ? `Updated ${timeAgo(data.fetchedAt)} · checks again every 5 minutes` : 'Loading the latest news…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={reload}
            disabled={loading}
            className="rounded-full bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
          <NotifyButton />
        </div>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        {[{ id: 'all', name: 'All sources' }, ...(data?.sources ?? [])].map((s) => (
          <button
            key={s.id}
            onClick={() => setSource(s.id)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              source === s.id
                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                : 'border-slate-700 text-slate-300 hover:border-slate-500'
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

      {error && (
        <p className="mb-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-200">
          Couldn’t load news: {error}
        </p>
      )}
      {failed.length > 0 && (
        <p className="mb-4 text-xs text-amber-300/80">Not reachable right now: {failed.map((s) => s.name).join(', ')}</p>
      )}

      <main className="flex flex-col gap-3">
        {items.map((item) => (
          <NewsCard key={item.id} item={item} isNew={newIds.has(item.id)} />
        ))}
        {data && items.length === 0 && <p className="text-center text-slate-500">No stories match.</p>}
      </main>

      <footer className="mt-10 text-center text-xs text-slate-500">
        Headlines and links come from each source’s public RSS feed. Click a story to read it on the original site.
      </footer>
    </div>
  );
}
