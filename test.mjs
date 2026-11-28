// node test.mjs — checks the timestamp math inside index.html
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const core = html.split('// core:start')[1].split('// core:end')[0];
const { midnightUnix, zoneSummary } = new Function(core + 'return { midnightUnix, zoneSummary };')();
const zones = html.match(/const RAW = `([^`]*)`/)[1].split(';').map(r => r.split('|')[1]);
assert.ok(zones.every(Boolean), 'malformed zone row');

const now = Date.UTC(2026, 10, 28, 20); // 2026-11-28 20:00Z
const u = (...a) => Date.UTC(...a) / 1000;
assert.equal(midnightUnix('America/New_York', now), u(2026, 10, 28, 5));
assert.equal(midnightUnix('Asia/Kolkata', now), u(2026, 10, 28, 18, 30));      // +5:30, already Nov 29 there
assert.equal(midnightUnix('Asia/Kathmandu', now), u(2026, 10, 28, 18, 15));    // +5:45
assert.equal(midnightUnix('Australia/Lord_Howe', now), u(2026, 10, 28, 13));   // +11 summer (half-hour DST)
assert.equal(midnightUnix('Pacific/Chatham', now), u(2026, 10, 28, 10, 15));   // +13:45
// Chile skips 00:00 on 2026-09-06 (DST starts) -> use next real midnight
assert.equal(midnightUnix('America/Santiago', Date.UTC(2026, 8, 6, 12)), u(2026, 8, 7, 3));

assert.equal(zoneSummary('America/New_York', 'US', now), 'EST (UTC-5) / EDT (UTC-4)');
assert.equal(zoneSummary('Europe/London', 'GB', now), 'GMT (UTC+0) / BST (UTC+1)');
assert.equal(zoneSummary('Asia/Kolkata', 'IN', now), 'IST (UTC+5:30)');

// every zone, every day of the year: result must read 12:00 AM (never PM) in that zone
let n = 0;
for (const z of zones) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit', hour12: true });
  for (let d = 0; d < 366; d += 1) {
    const t = midnightUnix(z, Date.UTC(2026, 0, 1, 12) + d * 864e5);
    assert.equal(f.format(t * 1000).replace(/\s/g, ' '), '12:00 AM', `${z} day ${d}`);
    n++;
  }
}
for (const z of ['Asia/Kathmandu', 'Australia/Adelaide', 'Asia/Tokyo', 'Europe/Berlin', 'America/St_Johns', 'Australia/Sydney', 'America/Sao_Paulo', 'Asia/Dubai']) console.log(z.padEnd(20), zoneSummary(z, ({ 'Asia/Kathmandu': 'NP', 'Australia/Adelaide': 'AU', 'Asia/Tokyo': 'JP', 'Europe/Berlin': 'DE', 'America/St_Johns': 'CA', 'Australia/Sydney': 'AU', 'America/Sao_Paulo': 'BR', 'Asia/Dubai': 'AE' })[z], now));
console.log(`ok: ${zones.length} zones, ${n} midnights checked`);
