import { useEffect, useState } from 'react';
import NewsFeed from './components/NewsFeed.jsx';
import Schedule from './components/Schedule.jsx';
import Following from './components/Following.jsx';
import NotifyButton from './components/NotifyButton.jsx';
import { useJson, useTick } from './lib/useJson.js';
import { useFollows } from './lib/useFollows.js';

const SCHEDULE_REFRESH_MS = 30 * 60 * 1000;
const TABS = [
  { id: 'news', label: 'News' },
  { id: 'schedule', label: 'This week' },
  { id: 'following', label: 'Following' },
];

function tabFromHash() {
  const id = window.location.hash.slice(1);
  return TABS.some((t) => t.id === id) ? id : 'news';
}

export default function App() {
  const [tab, setTab] = useState(tabFromHash);
  const { follows, toggle, sync } = useFollows();
  const schedule = useJson('/api/schedule', SCHEDULE_REFRESH_MS, sync);
  useTick(); // keep countdowns and "ago" labels fresh

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (id) => {
    window.location.hash = id;
    setTab(id);
  };
  const followCount = Object.keys(follows).length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">
          Animeverse <span className="text-rose-400">News</span>
        </h1>
        <NotifyButton />
      </header>

      <nav className="mb-6 flex gap-1 rounded-xl bg-slate-900 p-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => go(t.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === t.id ? 'bg-rose-500 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {t.label}
            {t.id === 'following' && followCount > 0 && ` (${followCount})`}
          </button>
        ))}
      </nav>

      {/* All tabs stay mounted so news and episode checks keep running in the background. */}
      <div hidden={tab !== 'news'}>
        <NewsFeed />
      </div>
      <div hidden={tab !== 'schedule'}>
        <Schedule schedule={schedule} follows={follows} onToggle={toggle} />
      </div>
      <div hidden={tab !== 'following'}>
        <Following follows={follows} onToggle={toggle} goToSchedule={() => go('schedule')} />
      </div>
    </div>
  );
}
