import { useState } from 'react';
import { NOTIFY_KEY, notificationsOn } from '../lib/notify.js';

export default function NotifyButton() {
  const supported = 'Notification' in window;
  const [on, setOn] = useState(() => supported && notificationsOn());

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
      new Notification('Animeverse News', {
        body: 'You’ll get a pop-up for new stories and for new episodes of shows you follow (while this site is open in a tab).',
        icon: '/favicon.svg',
      });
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
