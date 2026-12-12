export const NOTIFY_KEY = 'animeverse.notify';

export function notificationsOn() {
  return 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem(NOTIFY_KEY) === 'on';
}

export function popUp(title, { body, icon, link, tag } = {}) {
  if (!notificationsOn()) return;
  const n = new Notification(title, { body, icon: icon || '/favicon.svg', tag });
  if (link) n.onclick = () => window.open(link, '_blank', 'noopener');
}
