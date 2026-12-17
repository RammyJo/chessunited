export const focusWindows = [
  { id: 'manila', start: '2026-12-14', end: '2027-01-02' },
  { id: 'january', start: '2026-12-14', end: '2027-01-31' },
];
export function activeHomeFocus(today) {
  return [...focusWindows.filter(window => today >= window.start && today <= window.end).map(window => window.id), 'school', 'coaching'];
}
