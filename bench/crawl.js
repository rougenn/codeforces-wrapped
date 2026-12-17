// Crawls the raw data for the benchmark. Resumable: users already saved are skipped.
//   docker run --rm -v "$PWD/bench":/bench node:22-alpine node /bench/crawl.js
// Output: bench/data/ratedList.json, bench/data/problemCounts.json, bench/data/users/<handle>.json.gz
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DATA = path.join(__dirname, 'data');
const USERS = path.join(DATA, 'users');
fs.mkdirSync(USERS, { recursive: true });

const TOP_N = +process.env.TOP_N || 200;
const PER_RANK = +process.env.PER_RANK || 40;
const GAP_MS = 2050;
const RANK_MIN = [0, 1200, 1400, 1600, 1900, 2100, 2300, 2400, 2600, 3000];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function call(method, params) {
  const url = `https://codeforces.com/api/${method}?${new URLSearchParams(params)}`;
  for (let attempt = 0; attempt < 6; attempt++) {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    let res;
    try {
      const r = await fetch(url);
      res = await r.json().catch(() => ({ status: 'FAILED', comment: `HTTP ${r.status}` }));
    } catch (e) {
      res = { status: 'FAILED', comment: 'network ' + e.message };
    }
    if (res.status === 'OK') return res.result;
    if (/not found/i.test(res.comment || '')) throw new Error(res.comment);
    console.log(`  retry ${method} (${res.comment})`);
    await sleep(3000 * (attempt + 1));
  }
  throw new Error(`gave up on ${method} ${JSON.stringify(params)}`);
}

// deterministic RNG so reruns pick the same sample
function rng(seed) {
  return () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const trimSub = (s) => ({
  contestId: s.contestId,
  creationTimeSeconds: s.creationTimeSeconds,
  relativeTimeSeconds: s.relativeTimeSeconds,
  verdict: s.verdict,
  programmingLanguage: s.programmingLanguage,
  passedTestCount: s.passedTestCount,
  timeConsumedMillis: s.timeConsumedMillis,
  memoryConsumedBytes: s.memoryConsumedBytes,
  problem: { contestId: s.problem.contestId, index: s.problem.index, name: s.problem.name, rating: s.problem.rating, tags: s.problem.tags },
  author: { participantType: s.author.participantType },
});

(async () => {
  const listFile = path.join(DATA, 'ratedList.json');
  let list;
  if (fs.existsSync(listFile)) list = JSON.parse(fs.readFileSync(listFile));
  else {
    console.log('fetching user.ratedList (active users)…');
    const raw = await call('user.ratedList', { activeOnly: 'true', includeRetired: 'false' });
    list = raw.map((u) => ({
      handle: u.handle, rating: u.rating, maxRating: u.maxRating, rank: u.rank, maxRank: u.maxRank,
      country: u.country || null, organization: u.organization || null,
      registrationTimeSeconds: u.registrationTimeSeconds, titlePhoto: u.titlePhoto, avatar: u.avatar,
      firstName: u.firstName, contribution: u.contribution, friendOfCount: u.friendOfCount,
    }));
    fs.writeFileSync(listFile, JSON.stringify({ fetchedAt: Date.now(), users: list }));
    list = { fetchedAt: Date.now(), users: list };
  }
  console.log(`active rated users: ${list.users.length}`);

  const pcFile = path.join(DATA, 'problemCounts.json');
  if (!fs.existsSync(pcFile)) {
    console.log('fetching problemset.problems…');
    const ps = await call('problemset.problems', {});
    const counts = {};
    for (const p of ps.problems) counts[p.contestId] = (counts[p.contestId] || 0) + 1;
    fs.writeFileSync(pcFile, JSON.stringify(counts));
  }

  const users = [...list.users].sort((a, b) => b.rating - a.rating);
  const top = users.slice(0, TOP_N);
  const topSet = new Set(top.map((u) => u.handle));
  const rand = rng(20261217);
  const sample = [];
  RANK_MIN.forEach((min, i) => {
    const max = RANK_MIN[i + 1] ?? 1e9;
    const pool = users.filter((u) => u.rating >= min && u.rating < max && !topSet.has(u.handle));
    for (let k = pool.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [pool[k], pool[j]] = [pool[j], pool[k]];
    }
    sample.push(...pool.slice(0, PER_RANK));
  });
  const todo = [...top, ...sample];
  fs.writeFileSync(path.join(DATA, 'selection.json'), JSON.stringify({ top: top.map((u) => u.handle), sample: sample.map((u) => u.handle) }));
  console.log(`crawling ${todo.length} users (${top.length} top + ${sample.length} sampled)`);

  let done = 0;
  for (const u of todo) {
    done++;
    const file = path.join(USERS, encodeURIComponent(u.handle) + '.json.gz');
    if (fs.existsSync(file)) continue;
    try {
      const rating = await call('user.rating', { handle: u.handle });
      const status = await call('user.status', { handle: u.handle });
      fs.writeFileSync(file, zlib.gzipSync(JSON.stringify({ info: u, rating, status: status.map(trimSub) })));
      if (done % 10 === 0) console.log(`  ${done}/${todo.length} ${u.handle}`);
    } catch (e) {
      console.log(`  skip ${u.handle}: ${e.message}`);
    }
  }
  console.log('crawl done');
})();
