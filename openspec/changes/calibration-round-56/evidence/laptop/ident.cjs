// node ident.cjs BEFORE_DIR AFTER_DIR OUT.md : compares two public/data trees. JSON files: every leaf path that differs. Text files: every changed line (diff).
// Other files: byte compare. Each difference is tagged "allowed?" when it is a calibration status, a revision, a date or text that names the calibration status; everything is listed for review.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [before, after, out] = process.argv.slice(2);
const walk = (d, r = '') => fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d, path.join(r, e.name)) : [path.join(r, e.name)]);
const B = new Set(walk(before)), A = new Set(walk(after));
const files = [...new Set([...B, ...A])].sort();
const KEYOK = /(^|\.)(calibration|revision|sourceRevision|date|generated|generatedAt|builtAt|createdAt|updatedAt|timestamp)(\.|$)/i;
const TEXTOK = /calibrat|uncalibrated|assessment|20\d\d-\d\d-\d\d|revision|[0-9a-f]{7,12}\b/i;
const L = [], summary = { identical: 0, onlyAllowed: 0, other: 0, oneSide: 0 };
const short = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s === undefined ? '(absent)' : s.length > 160 ? s.slice(0, 160) + '…' : s; };
for (const f of files) {
  if (!B.has(f) || !A.has(f)) { summary.oneSide++; L.push(`## ${f}: only ${B.has(f) ? 'before' : 'after'}`); continue; }
  const pb = path.join(before, f), pa = path.join(after, f);
  const xb = fs.readFileSync(pb), xa = fs.readFileSync(pa);
  if (xb.equals(xa)) { summary.identical++; continue; }
  const diffs = [];
  if (f.endsWith('.json')) {
    const walkJ = (x, y, p) => {
      if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) {
        for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walkJ(x[k], y[k], [...p, k]);
      } else if (JSON.stringify(x) !== JSON.stringify(y)) {
        const key = p.join('.');
        const ok = KEYOK.test(key) || (typeof x === 'string' && typeof y === 'string' && /calibrat/i.test(x + y));
        diffs.push({ ok, text: `${key}: ${short(x)} -> ${short(y)}` });
      }
    };
    walkJ(JSON.parse(xb.toString('utf8')), JSON.parse(xa.toString('utf8')), []);
  } else if (/\.(md|txt|svg|html|xml|csv)$/.test(f)) {
    const d = cp.spawnSync('diff', [pb, pa], { encoding: 'utf8' }).stdout.split('\n').filter((l) => /^[<>]/.test(l));
    for (const l of d) diffs.push({ ok: TEXTOK.test(l), text: l.length > 300 ? l.slice(0, 300) + '…' : l });
  } else {
    diffs.push({ ok: false, text: `binary, ${xb.length} -> ${xa.length} bytes` });
  }
  const bad = diffs.filter((d) => !d.ok).length;
  if (bad) summary.other++; else summary.onlyAllowed++;
  L.push(`## ${f}: ${diffs.length} difference(s), ${bad} not obviously allowed`);
  for (const d of diffs) L.push(`- ${d.ok ? 'allowed?' : 'CHECK'} ${d.text}`);
}
const head = `files ${files.length}: identical ${summary.identical}, only allowed-looking differences ${summary.onlyAllowed}, other differences ${summary.other}, on one side only ${summary.oneSide}`;
fs.writeFileSync(out, `# Identity check\n\n${before} -> ${after}\n\n${head}\n\n${L.join('\n')}\n`);
console.log(head);
