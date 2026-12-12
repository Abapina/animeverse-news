import { clock, timeUntil } from '../lib/time.js';

export function FollowButton({ followed, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={followed}
      title={followed ? 'Unfollow' : 'Follow: get a pop-up when new episodes air'}
      className={`shrink-0 rounded-full border px-3 py-1 text-sm transition ${
        followed ? 'border-rose-400 bg-rose-500 text-white hover:bg-rose-400' : 'border-slate-600 text-slate-300 hover:border-rose-400 hover:text-rose-200'
      }`}
    >
      {followed ? '★ Following' : '☆ Follow'}
    </button>
  );
}

export default function ShowRow({ show, followed, onToggle, showTime = true }) {
  const next = show.next;
  const out = next && next.airingAt <= Date.now() / 1000;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
      <a href={show.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
        {show.cover ? (
          <img src={show.cover} alt="" loading="lazy" className="h-16 w-12 rounded-md object-cover" />
        ) : (
          <div className="h-16 w-12 rounded-md bg-slate-800" />
        )}
      </a>
      <div className="min-w-0 flex-1">
        <a href={show.url} target="_blank" rel="noopener noreferrer" className="line-clamp-1 font-semibold text-slate-100 hover:text-rose-200">
          {show.title}
        </a>
        <p className="text-sm text-slate-400">
          {next ? (
            <>
              Episode {next.episode}
              {show.episodes ? ` of ${show.episodes}` : ''} ·{' '}
              {showTime && <span>{clock(next.airingAt)} · </span>}
              <span className={out ? 'font-semibold text-emerald-300' : 'text-rose-300'}>{timeUntil(next.airingAt)}</span>
            </>
          ) : show.finished ? (
            'Finished airing (or on break)'
          ) : (
            'No upcoming episode announced'
          )}
        </p>
        {show.genres?.length > 0 && <p className="line-clamp-1 text-xs text-slate-500">{show.genres.join(' · ')}</p>}
      </div>
      <FollowButton followed={followed} onClick={() => onToggle(show)} />
    </div>
  );
}
