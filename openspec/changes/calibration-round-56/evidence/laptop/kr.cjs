// node kr.cjs label=FILE ...: pulls the keep-rule lines (round 55 table) out of assessment reports.
const fs = require('fs');
const out = {};
for (const a of process.argv.slice(2)) {
  const [label, file] = a.split('=');
  const t = fs.readFileSync(file, 'utf8');
  const lines = t.split('\n');
  const sumHead = lines.findIndex((l) => l.startsWith('| Period | D16 | D5 | Station rule, recent counts, fitted'));
  const row = (p) => { for (let i = sumHead + 2; i < lines.length && lines[i].startsWith('|'); i++) { const c = lines[i].split('|').map((s) => s.trim()); if (c[1] === p) return c; } return null; };
  const am = row('am_peak'), md = row('midday'), pm = row('pm_peak');
  // Headline shares: the PM one is the line that says "(D5 holds)" or "(D5 fails)"; fall back to the third occurrence.
  const hs = lines.filter((l) => l.startsWith('Headline shares:'));
  const d5 = hs.find((l) => /D5/.test(l)) ?? hs[2] ?? '';
  const ws = lines.filter((l) => /^\| (am_peak|pm_peak) \| (Hillegass|Colby) [A-Za-z ]+ (NB|SB) \|/.test(l));
  const wsYes = ws.filter((l) => l.split('|').map((s) => s.trim())[7] === 'yes').length;
  const status = (lines.find((l) => l.startsWith('Suggested status')) ?? '').slice(0, 400);
  out[label] = {
    pmFitted: pm?.[4], pmHeld: pm?.[5], amFitted: am?.[4], amHeld: am?.[5],
    d5: d5.replace(/^Headline shares: /, ''), wholeStreet: `${wsYes} of ${ws.length}`,
    d16: `am ${am?.[2]}, midday ${md?.[2]}, pm ${pm?.[2]}`, d5cell: pm?.[3], wholeStreetCell: `am ${am?.[6]}, pm ${pm?.[6]}`, status,
  };
}
console.log(JSON.stringify(out, null, 1));
