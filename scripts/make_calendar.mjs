/**
 * Generate RFC 5545 calendars for tournaments and recurring Saturday chess.
 *
 * Times are converted from Asia/Manila (UTC+08:00) to UTC so no VTIMEZONE
 * block is required. Output uses CRLF and RFC-compliant line folding.
 *
 * Runs before astro build so the URLs follow SITE_URL on every deployment.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SITE_URL } from './site-url.mjs';
import { januaryEvents } from '../src/data/january-2027.mjs';
import { regionalEvents } from '../src/data/regional-events.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'calendar');
const SITE = SITE_URL;

const events = [
  {
    file: 'chess-united-saturday-chess.ics',
    uid: 'chess-united-saturday-chess@chessunited',
    updated: true,
    start: '20261121T020000Z', // 10:00 Asia/Manila
    end: '20261121T060000Z', // 14:00 Asia/Manila
    recurrence: 'FREQ=WEEKLY;BYDAY=SA',
    summary: 'Saturday chess at SM City La Union',
    location: 'SM City La Union, San Fernando City, La Union',
    description: 'Chess for everyone: kids, teens and adults. Every Saturday, 10:00 AM to 2:00 PM. Join the club group for updates: https://m.me/j/HytA8igzNnAWDEXo/?send_source=gc:qr_code_scan_c',
    url: `${SITE}/events/#saturday-chess`,
  },
  {
    file: 'chess-united-tournament-2-0.ics',
    uid: 'chess-united-tournament-2-0-2026@chessunited',
    start: '20261107T020000Z', // 10:00 Asia/Manila
    end: '20261107T100000Z', // 18:00 Asia/Manila
    summary: 'Chess United Tournament 2.0',
    location: 'Robinsons Mall La Union, San Fernando City, La Union',
    description:
      'Open Division (13 and above): registration PHP 350. ' +
      'Kiddies Division (12 and below): registration PHP 300. ' +
      'Tournament runs 10:00 AM to 6:00 PM.',
    url: `${SITE}/events/#tournament-2-0`,
  },
  {
    file: 'chess-united-super-mario-cup.ics',
    uid: 'ortega-super-mario-cup-2026@chessunited',
    start: '20261212',
    end: '20261213',
    dateOnly: true,
    updated: true,
    summary: 'Chess United Tournament 3.0',
    location: 'SM City La Union, San Fernando City, La Union',
    description: 'Register for Tournament 3.0 at https://chessunitedglobal.com/register/ . Standard entry fees: Open PHP350 and Kids PHP300; current offers appear on the registration form. Time and remaining tournament details to be announced.',
    stamp: '20261207T000000Z', sequence: 3,
    url: `${SITE}/events/tournament-3-0/`,
  },
  {
    file: 'chess-united-manila-december-19.ics',
    uid: 'chess-united-manila-20261219@chessunited',
    start: '20261219', end: '20261220', dateOnly: true,
    updated: true, stamp: '20261207T000000Z', sequence: 1,
    summary: 'Manila partner tournament - December 19',
    location: 'Manila, Metro Manila - venue to be announced',
    description: 'Chess United Manila is partnering with this December 19 tournament. Official name, venue, time, organiser and registration details to follow.',
    url: `${SITE}/events/manila-december-19/`,
  },
  {
    file: 'chess-united-manila-december-20.ics',
    uid: 'chess-united-manila-20261220@chessunited',
    start: '20261220', end: '20261221', dateOnly: true,
    updated: true, stamp: '20261207T000000Z', sequence: 1,
    summary: 'Manila partner tournament - December 20',
    location: 'Manila, Metro Manila - venue to be announced',
    description: 'Chess United Manila is partnering with this December 20 tournament. Official name, venue, time, organiser and registration details to follow.',
    url: `${SITE}/events/manila-december-20/`,
  },
];

// Keep poster-sourced local events in the calendar generator after they expire.
const nextDay = date => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10).replaceAll('-', '');
};
events.push(...regionalEvents.filter(event => event.date >= '2026-11-25').map(event => ({
  file: `${event.slug}.ics`, uid: `${event.slug}@chessunited`,
  start: event.date.replaceAll('-', ''), end: nextDay(event.endDate), dateOnly: true,
  updated: true, stamp: event.calendarUpdated ?? '20261125T000000Z', sequence: event.calendarSequence ?? 1, summary: event.name,
  location: `${event.venue}, ${event.locality}, ${event.region}`,
  description: [event.description, event.clubHistory, ...(event.calendarUpdated ? (event.contacts ?? []).map(contact => `${contact.name}: ${contact.phone}`) : [])].filter(Boolean).join('\n\n'), url: `${SITE}/events/${event.slug}/`,
})));

const esc = (text) =>
  text
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\n', '\\n');

/** Fold a content line to <=75 octets; continuation lines start with a space. */
function fold(line, limit = 75) {
  const chunks = [];
  let current = line;
  while (Buffer.byteLength(current, 'utf8') > limit) {
    let cut = Math.min(current.length, limit);
    while (Buffer.byteLength(current.slice(0, cut), 'utf8') > limit) cut -= 1;
    // Keep original spaces on the continuation line rather than at line ends.
    while (cut > 1 && current[cut - 1] === ' ') cut -= 1;
    chunks.push(current.slice(0, cut));
    current = ` ${current.slice(cut)}`;
    limit = 75;
  }
  chunks.push(current);
  return chunks;
}

await mkdir(OUT, { recursive: true });

for (const event of events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chess United//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${event.stamp ?? (event.updated ? '20261119T090000Z' : '20261023T000000Z')}`,
    ...(event.updated ? [`LAST-MODIFIED:${event.stamp ?? '20261119T090000Z'}`, `SEQUENCE:${event.sequence ?? 1}`] : []),
    `DTSTART${event.dateOnly ? ';VALUE=DATE' : ''}:${event.start}`,
    `DTEND${event.dateOnly ? ';VALUE=DATE' : ''}:${event.end}`,
    ...(event.recurrence ? [`RRULE:${event.recurrence}`] : []),
    `SUMMARY:${esc(event.summary)}`,
    `LOCATION:${esc(event.location)}`,
    `DESCRIPTION:${esc(event.description)}`,
    `URL:${event.url}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const payload = `${lines.flatMap((line) => fold(line)).join('\r\n')}\r\n`;
  const file = path.join(OUT, event.file);
  await writeFile(file, payload, 'utf8');
  console.log(`calendar: ${event.file} (${Buffer.byteLength(payload, 'utf8')} bytes)`);
}

// A January overview: the return date is confirmed; weekly sessions follow the
// standing timetable and remain tentative until the club confirms each one.
const januaryLines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chess United//January 2027//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
for (const event of januaryEvents) {
  const weekly = event.kind === 'weekly';
  const day = event.date.replaceAll('-', '');
  januaryLines.push('BEGIN:VEVENT',`UID:chess-united-january-${day}@chessunited`,'DTSTAMP:20261214T000000Z',
    weekly ? `DTSTART:${day}T020000Z` : `DTSTART;VALUE=DATE:${day}`,
    weekly ? `DTEND:${day}T060000Z` : `DTEND;VALUE=DATE:${nextDay(event.date)}`,
    `SUMMARY:${esc(event.title)}`,`DESCRIPTION:${esc(event.note)}`,
    `LOCATION:${esc(weekly?'SM City La Union, San Fernando City, La Union':'La Union')}`,
    `URL:${SITE}${event.href}`,`STATUS:${weekly?'TENTATIVE':'CONFIRMED'}`,'END:VEVENT');
}
januaryLines.push('END:VCALENDAR');
const januaryCRLF = String.fromCharCode(13,10);
await writeFile(path.join(OUT,'chess-united-january-2027.ics'),januaryLines.flatMap(line=>fold(line)).join(januaryCRLF)+januaryCRLF,'utf8');
