export const januaryEvents = [
  { date: '2027-01-02', day: 2, title: 'Return to La Union', note: 'Chess United returns from Manila.', href: '/manila/', kind: 'return' },
  ...[9, 16, 23, 30].map(day => ({
    date: `2027-01-${String(day).padStart(2, '0')}`, day,
    title: 'Regular Saturday chess',
    note: 'Standing weekly schedule: SM City La Union, 10 AM–2 PM. Confirm the individual session with the club.',
    href: '/visit/#weekly', kind: 'weekly',
  })),
];
const offset = (new Date('2027-01-01T00:00:00Z').getUTCDay() + 6) % 7;
export const januaryWeeks = Array.from({ length: Math.ceil((offset + 31) / 7) }, (_, week) =>
  Array.from({ length: 7 }, (_, weekday) => {
    const day = week * 7 + weekday - offset + 1;
    return day >= 1 && day <= 31 ? { day, date: `2027-01-${String(day).padStart(2, '0')}`, event: januaryEvents.find(event => event.day === day) } : null;
  })
);
