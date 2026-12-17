// Builds public/bench.json from the crawled data in bench/data.
//   node bench/build.js [year]
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { compute, rankOf } = require('../public/stats.js');

const DATA = path.join(__dirname, 'data');
const OUT = path.join(__dirname, '..', 'public', 'bench.json');
const YEAR = +process.argv[2] || new Date().getUTCFullYear();
const METRICS = ['solved', 'submissions', 'acceptanceRate', 'oneShotRate', 'activeDays', 'longestStreak', 'avgDifficulty', 'hardest', 'ratedContests', 'ratingChange', 'fastestSeconds'];

const { users: list, fetchedAt } = JSON.parse(fs.readFileSync(path.join(DATA, 'ratedList.json')));
const problemCounts = JSON.parse(fs.readFileSync(path.join(DATA, 'problemCounts.json')));
const selection = JSON.parse(fs.readFileSync(path.join(DATA, 'selection.json')));

// ---- rating distributions (world / country / organization), each sorted desc
const byCountry = {};
const byOrg = {};
for (const u of list) {
  (byCountry[u.country || ''] ||= []).push(u.rating);
  if (u.organization) (byOrg[u.organization] ||= []).push(u.rating);
}
const desc = (a) => a.sort((x, y) => y - x);
for (const k in byCountry) desc(byCountry[k]);
for (const k in byOrg) if (byOrg[k].length < 3) delete byOrg[k]; else desc(byOrg[k]);

// ---- per-user yearly metrics
const rows = [];
const topSet = new Set(selection.top);
for (const handle of [...selection.top, ...selection.sample]) {
  const file = path.join(DATA, 'users', encodeURIComponent(handle) + '.json.gz');
  if (!fs.existsSync(file)) continue;
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  const d = compute({ ...raw, blogs: [] }, YEAR, 'UTC', { problemCounts });
  // all-time tag taste for "twin" matching
  const solvedEver = new Map();
  for (const s of raw.status) if (s.verdict === 'OK') solvedEver.set(`${s.problem.contestId}-${s.problem.index}`, s.problem.tags || []);
  const taste = {};
  for (const tags of solvedEver.values()) for (const t of tags) if (!t.startsWith('*')) taste[t] = (taste[t] || 0) + 1;
  rows.push({ handle, info: raw.info, top: topSet.has(handle), m: d.metrics, taste });
}

const dist = (rs) => {
  const out = { n: 0 };
  const active = rs.filter((r) => r.m.submissions > 0);
  out.n = active.length;
  for (const k of METRICS) {
    const vals = active.map((r) => r.m[k]).filter((v) => v != null);
    out[k] = vals.sort((a, b) => a - b).map((v) => (k.endsWith('Rate') ? Math.round(v * 1000) / 1000 : v));
  }
  return out;
};

const byRank = {};
for (const r of rows) (byRank[rankOf(r.info.rating).title] ||= []).push(r);

const bench = {
  year: YEAR,
  builtAt: new Date().toISOString(),
  snapshotAt: new Date(fetchedAt).toISOString(),
  activeUsers: list.length,
  countries: byCountry,
  orgs: byOrg,
  groups: {
    top: dist(rows.filter((r) => r.top)),
    ...Object.fromEntries(Object.entries(byRank).map(([k, rs]) => [k, dist(rs)])),
  },
  top: rows
    .filter((r) => r.top)
    .map((r) => {
      const total = Object.values(r.taste).reduce((a, b) => a + b, 0) || 1;
      const taste = Object.fromEntries(
        Object.entries(r.taste)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([t, c]) => [t, Math.round((c / total) * 1000) / 1000])
      );
      return { handle: r.handle, rating: r.info.rating, country: r.info.country, avatar: r.info.titlePhoto, taste };
    }),
  problemCounts,
};
fs.writeFileSync(OUT, JSON.stringify(bench));
console.log(`wrote ${OUT}: ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${rows.length} users, year ${YEAR}`);
for (const [k, g] of Object.entries(bench.groups)) console.log(`  ${k}: ${g.n} active`);
