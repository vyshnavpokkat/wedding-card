export const weddingTime = Date.parse('2027-01-19T17:00:00+05:30');

export function countdownText(now = Date.now()) {
  const remaining = Math.floor((weddingTime - now) / 1000);
  if (remaining <= 0) return 'January 19, 2027 · 5:00 PM';
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  return `${days} days ${hours} hours ${minutes} min ${seconds} sec`;
}
