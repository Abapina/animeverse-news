import ShowRow from './ShowRow.jsx';
import { notificationsOn } from '../lib/notify.js';

export default function Following({ follows, onToggle, goToSchedule }) {
  const shows = Object.values(follows).sort(
    (a, b) => (a.next?.airingAt ?? Infinity) - (b.next?.airingAt ?? Infinity) || a.title.localeCompare(b.title),
  );

  if (shows.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
        <p className="mb-3">You’re not following any shows yet.</p>
        <button onClick={goToSchedule} className="rounded-full bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-400">
          Browse this week’s schedule
        </button>
      </section>
    );
  }

  return (
    <section>
      {!notificationsOn() && (
        <p className="mb-4 rounded-lg border border-amber-700/60 bg-amber-950/40 p-3 text-sm text-amber-200">
          Turn on notifications (top right) to get a pop-up when a new episode of these shows airs.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {shows.map((s) => (
          <ShowRow key={s.id} show={s} followed onToggle={onToggle} />
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">Your follows are saved in this browser only.</p>
    </section>
  );
}
