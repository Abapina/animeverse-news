import { useCallback, useEffect, useRef, useState } from 'react';
import { popUp } from './notify.js';

const KEY = 'animeverse.follows';
const MAX_POPUP_AGE_S = 48 * 3600; // don't pop up for episodes that aired more than 2 days ago

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

// Followed shows live in this browser's localStorage: no account needed.
// Each entry remembers the next episode we know of and the last episode we announced,
// so a pop-up fires once when an episode's air time passes (even if the tab was closed then).
export function useFollows() {
  const [follows, setFollows] = useState(load);
  const ref = useRef(follows);

  const save = useCallback((next) => {
    ref.current = next;
    localStorage.setItem(KEY, JSON.stringify(next));
    setFollows(next);
  }, []);

  // Keep several open tabs in step.
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && save(load());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [save]);

  const toggle = useCallback(
    (show) => {
      const next = { ...ref.current };
      if (next[show.id]) delete next[show.id];
      else
        next[show.id] = {
          id: show.id,
          title: show.title,
          cover: show.cover,
          url: show.url,
          next: show.next,
          finished: false,
          // only announce episodes that air after you follow
          notifiedEp: show.next ? show.next.episode - 1 : 0,
        };
      save(next);
    },
    [save],
  );

  // Announce any followed episode whose air time has passed.
  const checkAired = useCallback(() => {
    const now = Date.now() / 1000;
    let changed = false;
    const next = { ...ref.current };
    for (const f of Object.values(next)) {
      if (f.next && f.next.airingAt <= now && f.notifiedEp < f.next.episode) {
        if (now - f.next.airingAt < MAX_POPUP_AGE_S) {
          popUp(`${f.title}: Episode ${f.next.episode} is out!`, { body: 'Tap to open it on AniList.', icon: f.cover, link: f.url, tag: `ep-${f.id}-${f.next.episode}` });
        }
        next[f.id] = { ...f, notifiedEp: f.next.episode };
        changed = true;
      }
    }
    if (changed) save(next);
  }, [save]);

  // Fold a fresh schedule into the follows (after announcing anything that aired).
  const sync = useCallback(
    (schedule) => {
      checkAired();
      const byId = new Map(schedule.shows.map((s) => [s.id, s]));
      const next = { ...ref.current };
      for (const f of Object.values(next)) {
        const s = byId.get(f.id);
        // A followed show missing from the airing list has finished its run (or is on break).
        next[f.id] = s ? { ...f, title: s.title, cover: s.cover, url: s.url, next: s.next, finished: false } : { ...f, finished: true };
      }
      save(next);
    },
    [checkAired, save],
  );

  useEffect(() => {
    checkAired();
    const t = setInterval(checkAired, 30 * 1000);
    return () => clearInterval(t);
  }, [checkAired]);

  return { follows, toggle, sync };
}
