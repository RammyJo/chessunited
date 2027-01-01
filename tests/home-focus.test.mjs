import test from 'node:test';
import assert from 'node:assert/strict';
import { activeHomeFocus } from '../public/scripts/home-focus-dates.js';
import { januaryEvents, januaryWeeks } from '../src/data/january-2027.mjs';
import { readFileSync } from 'node:fs';
test('January homepage prioritizes La Union, Center, School and coaching; calendar promotion Jan 1–15',()=>{
 assert.deepEqual(activeHomeFocus('2026-12-13'),['school','coaching']);
 assert.deepEqual(activeHomeFocus('2026-12-14'),['manila','school','coaching','january']);
 for(const date of ['2027-01-01','2027-01-02','2027-01-15']) assert.deepEqual(activeHomeFocus(date),['la-union','center','school','coaching','january']);
 for(const date of ['2027-01-16','2027-01-31']) assert.deepEqual(activeHomeFocus(date),['la-union','center','school','coaching']);
 assert.deepEqual(activeHomeFocus('2027-02-01'),['school','coaching']);
});
test('January grid places each date on its actual weekday and keeps January 2 as a return day',()=>{
 const cells=januaryWeeks.flat().filter(Boolean);assert.equal(cells.length,31);assert.equal(new Set(cells.map(c=>c.date)).size,31);
 for(const week of januaryWeeks)for(const [weekday,cell] of week.entries())if(cell)assert.equal((new Date(cell.date+'T00:00:00Z').getUTCDay()+6)%7,weekday);
 assert.equal(januaryEvents.find(e=>e.day===2).kind,'return');
 assert.deepEqual(januaryEvents.filter(e=>e.kind==='weekly').map(e=>e.day),[9,16,23,30]);
});
test('January calendar distinguishes confirmed return from the regular session pattern',()=>{
 const bytes=readFileSync('public/calendar/chess-united-january-2027.ics'),text=bytes.toString();
 assert(text.includes('\r\n'));assert(!text.replaceAll('\r\n','').includes('\n'));
 for(const line of text.split('\r\n'))assert(Buffer.byteLength(line)<=75);
 const unfolded=text.replace(/\r\n /g,'');assert(unfolded.includes('DTSTART;VALUE=DATE:20270102'));
 assert(unfolded.includes('DTEND;VALUE=DATE:20270103'));
 assert.equal((unfolded.match(/STATUS:CONFIRMED/g)||[]).length,1);
 assert.equal((unfolded.match(/STATUS:TENTATIVE/g)||[]).length,4);
 assert.equal((unfolded.match(/BEGIN:VEVENT/g)||[]).length,5);
});
