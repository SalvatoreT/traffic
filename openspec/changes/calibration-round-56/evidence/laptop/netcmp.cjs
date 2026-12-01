// node netcmp.cjs OLD NEW: compares two network files field by field. Allowed: leftLanes on links 1051 and 3898 only. Exit 1 on anything else.
const fs = require('fs');
const [a, b] = process.argv.slice(2).map((p) => JSON.parse(fs.readFileSync(p, 'utf8')));
const ALLOWED = new Set(['link 1051 leftLanes', 'link 3898 leftLanes']);
const diffs = [];
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  if (k === 'nodes' || k === 'links') continue;
  if (!eq(a[k], b[k])) diffs.push(`top-level ${k}`);
}
for (const kind of ['nodes', 'links']) {
  const A = a[kind], B = b[kind];
  if (A.length !== B.length) diffs.push(`${kind} count ${A.length} -> ${B.length}`);
  for (let i = 0; i < Math.min(A.length, B.length); i++) {
    const x = A[i], y = B[i];
    for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (!eq(x[f], y[f])) diffs.push(`${kind === 'nodes' ? 'node' : 'link'} ${x.id ?? i} ${f}: ${JSON.stringify(x[f])} -> ${JSON.stringify(y[f])}`);
    }
  }
}
const bad = diffs.filter((d) => !ALLOWED.has(d.replace(/:.*$/, '')));
console.log(`network diffs: ${diffs.length}`);
for (const d of diffs) console.log(`  ${ALLOWED.has(d.replace(/:.*$/, '')) ? 'allowed' : 'NOT ALLOWED'}  ${d}`);
console.log(bad.length ? `RESULT: ${bad.length} difference(s) outside leftLanes on links 1051 and 3898` : 'RESULT: only allowed differences');
process.exit(bad.length ? 1 : 0);
