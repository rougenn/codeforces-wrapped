// Turns raw Codeforces data into a year summary. Runs in the browser (window.CFStats) and in Node.
(function (root) {
'use strict';

const RANKS = [
  [3000, 'legendary grandmaster', '#ff0000'],
  [2600, 'international grandmaster', '#ff0000'],
  [2400, 'grandmaster', '#ff0000'],
  [2300, 'international master', '#ff8c00'],
  [2100, 'master', '#ff8c00'],
  [1900, 'candidate master', '#aa00aa'],
  [1600, 'expert', '#0000ff'],
  [1400, 'specialist', '#03a89e'],
  [1200, 'pupil', '#008000'],
  [-1e9, 'newbie', '#808080'],
];

function rankOf(rating) {
  if (rating == null) return { title: 'unrated', color: '#808080' };
  const [, title, color] = RANKS.find(([min]) => rating >= min);
  return { title, color };
}

const VERDICT_LABELS = {
  OK: 'Accepted',
  WRONG_ANSWER: 'Wrong answer',
  TIME_LIMIT_EXCEEDED: 'Time limit',
  MEMORY_LIMIT_EXCEEDED: 'Memory limit',
  RUNTIME_ERROR: 'Runtime error',
  COMPILATION_ERROR: 'Compilation error',
  IDLENESS_LIMIT_EXCEEDED: 'Idleness limit',
  CHALLENGED: 'Hacked',
  SKIPPED: 'Skipped',
  PARTIAL: 'Partial',
};

const ARCHETYPES = {
  greedy: ['Greedy Gambler', 'You take the best-looking option and dare the judge to prove you wrong.'],
  dp: ['DP Monk', 'States, transitions, patience. You remember everything so you never compute twice.'],
  math: ['Number Whisperer', 'Where others see a problem, you see a formula waiting to be found.'],
  'constructive algorithms': ['Architect', 'Give you a "print any valid answer" and you build a cathedral.'],
  implementation: ['Code Machine', 'Long statements don\'t scare you. You just type until it\'s green.'],
  'brute force': ['Brute Forcer', 'Why be clever when n is small and you are fast?'],
  'data structures': ['Tree Surgeon', 'Segment trees, Fenwicks, DSUs. You pick the right tool every time.'],
  graphs: ['Path Finder', 'Every problem is a graph if you squint hard enough.'],
  'dfs and similar': ['Deep Diver', 'You go all the way down before you come back up.'],
  trees: ['Root Seeker', 'You walk trees the way most people walk their dog.'],
  'binary search': ['Bisector', 'Too high? Too low? You find the answer in log n.'],
  sortings: ['Order Keeper', 'Your first move: sort it. Your second: win.'],
  strings: ['String Theorist', 'Hashes, prefix functions, and a love of the letter "a".'],
  'number theory': ['Prime Hunter', 'GCDs, mods and sieves are your native language.'],
  combinatorics: ['Counter', 'You count things modulo 998244353 for fun.'],
  geometry: ['Geometer', 'Brave enough to compare floating point numbers.'],
  bitmasks: ['Bit Fiddler', 'XOR is your love language.'],
  'two pointers': ['Pointer Juggler', 'Left, right, left, right. Linear time and stylish.'],
  interactive: ['Conversationalist', 'You talk to the judge more than to most people.'],
  games: ['Game Theorist', 'Alice and Bob never stood a chance.'],
  probabilities: ['Gambler', 'Expected value is your favorite value.'],
  hashing: ['Collision Dodger', 'Random base, big mod, zero fear.'],
  'shortest paths': ['Navigator', 'Dijkstra would be proud.'],
};

const TIME_OF_DAY = [
  { key: 'night', from: 0, to: 5, prefix: 'Midnight', label: 'night owl' },
  { key: 'morning', from: 6, to: 11, prefix: 'Sunrise', label: 'early bird' },
  { key: 'afternoon', from: 12, to: 17, prefix: 'Daylight', label: 'afternoon grinder' },
  { key: 'evening', from: 18, to: 23, prefix: 'Twilight', label: 'evening coder' },
];

function langFamily(lang) {
  const l = lang.toLowerCase();
  if (/c\+\+|g\+\+|clang\+\+/.test(l)) return 'C++';
  if (/pypy|python/.test(l)) return 'Python';
  if (/kotlin/.test(l)) return 'Kotlin';
  if (/java(?!script)/.test(l)) return 'Java';
  if (/rust/.test(l)) return 'Rust';
  if (/c#|mono|\.net/.test(l)) return 'C#';
  if (/\bgo\b|golang/.test(l)) return 'Go';
  if (/javascript|node|v8/.test(l)) return 'JavaScript';
  if (/haskell/.test(l)) return 'Haskell';
  if (/pascal|delphi/.test(l)) return 'Pascal';
  if (/ruby/.test(l)) return 'Ruby';
  if (/scala/.test(l)) return 'Scala';
  if (/ocaml/.test(l)) return 'OCaml';
  if (/^gnu c|^c11|^c\b/.test(l)) return 'C';
  return lang;
}

function division(name) {
  if (/educational/i.test(name)) return 'Educational';
  const d1 = /div\.?\s*1/i.test(name);
  const d2 = /div\.?\s*2/i.test(name);
  if (d1 && d2) return 'Div. 1 + 2';
  if (d1) return 'Div. 1';
  if (d2) return 'Div. 2';
  if (/div\.?\s*3/i.test(name)) return 'Div. 3';
  if (/div\.?\s*4/i.test(name)) return 'Div. 4';
  if (/global round/i.test(name)) return 'Global';
  return 'Other';
}

function makeClock(tz) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const memo = new Map();
  return (ts) => {
    let v = memo.get(ts);
    if (v) return v;
    const p = {};
    for (const { type, value } of fmt.formatToParts(new Date(ts * 1000))) p[type] = value;
    v = {
      year: +p.year,
      date: `${p.year}-${p.month}-${p.day}`,
      month: +p.month,
      hour: +p.hour % 24,
      minute: +p.minute,
      weekday: p.weekday,
    };
    memo.set(ts, v);
    return v;
  };
}

const problemKey = (s) => `${s.problem.contestId ?? s.contestId ?? 'x'}-${s.problem.index}`;
const problemRef = (s) => ({
  name: s.problem.name,
  index: s.problem.index,
  contestId: s.problem.contestId ?? s.contestId ?? null,
  rating: s.problem.rating ?? null,
  tags: s.problem.tags || [],
  url:
    (s.problem.contestId ?? s.contestId) != null
      ? `https://codeforces.com/${(s.problem.contestId ?? s.contestId) >= 100000 ? 'gym' : 'contest'}/${
          s.problem.contestId ?? s.contestId
        }/problem/${s.problem.index}`
      : null,
});

const isRealVerdict = (v) => v && v !== 'TESTING' && v !== 'SKIPPED';

function countBy(arr, fn) {
  const m = new Map();
  for (const x of arr) {
    const k = fn(x);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

const sortedEntries = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);

function dayAdd(date, n) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function basicYear(subs, ratingHist, year, clock) {
  const ys = subs.filter((s) => clock(s.creationTimeSeconds).year === year && isRealVerdict(s.verdict));
  const solved = new Set(ys.filter((s) => s.verdict === 'OK').map(problemKey));
  const days = new Set(ys.map((s) => clock(s.creationTimeSeconds).date));
  const rated = ratingHist.filter((r) => clock(r.ratingUpdateTimeSeconds).year === year);
  return {
    year,
    submissions: ys.length,
    solved: solved.size,
    activeDays: days.size,
    ratedContests: rated.length,
    endRating: rated.length ? rated[rated.length - 1].newRating : null,
  };
}

function compute({ info, rating: ratingHist, status, blogs }, year, tz, extra = {}) {
  const problemCounts = extra.problemCounts || null;
  const clock = makeClock(tz);
  ratingHist = [...ratingHist].sort((a, b) => a.ratingUpdateTimeSeconds - b.ratingUpdateTimeSeconds);
  const allSubs = [...status].sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);
  const subs = allSubs.filter((s) => clock(s.creationTimeSeconds).year === year && isRealVerdict(s.verdict));

  const contestNames = new Map(ratingHist.map((r) => [r.contestId, r.contestName]));

  // ---------- profile ----------
  const regYear = clock(info.registrationTimeSeconds).year;
  const profile = {
    handle: info.handle,
    firstName: info.firstName || null,
    avatar: info.titlePhoto || info.avatar || null,
    rating: info.rating ?? null,
    maxRating: info.maxRating ?? null,
    rank: info.rank || 'unrated',
    rankColor: rankOf(info.rating).color,
    maxRank: info.maxRank || null,
    country: info.country || null,
    city: info.city || null,
    organization: info.organization || null,
    contribution: info.contribution ?? 0,
    friendOfCount: info.friendOfCount ?? 0,
    registrationYear: regYear,
    yearsOnCf: Math.max(0, year - regYear),
  };

  // ---------- verdicts ----------
  const verdictCounts = sortedEntries(countBy(subs, (s) => s.verdict)).map(([v, n]) => ({
    verdict: v,
    label: VERDICT_LABELS[v] || v.replace(/_/g, ' ').toLowerCase(),
    count: n,
  }));
  const vc = Object.fromEntries(verdictCounts.map((v) => [v.verdict, v.count]));
  const accepted = vc.OK || 0;

  // ---------- per-problem journeys ----------
  const byProblem = new Map();
  for (const s of subs) {
    const k = problemKey(s);
    if (!byProblem.has(k)) byProblem.set(k, []);
    byProblem.get(k).push(s);
  }
  const solvedBefore = new Set(
    allSubs.filter((s) => s.verdict === 'OK' && clock(s.creationTimeSeconds).year < year).map(problemKey)
  );

  let painful = null;
  let nemesis = null;
  let oneShots = 0;
  const solvedProblems = [];
  for (const [k, list] of byProblem) {
    const firstOk = list.findIndex((s) => s.verdict === 'OK');
    const wrong = list.filter((s, i) => s.verdict !== 'OK' && (firstOk === -1 || i < firstOk) && s.verdict !== 'COMPILATION_ERROR').length;
    if (firstOk !== -1) {
      const s = list[firstOk];
      solvedProblems.push({ key: k, sub: s, isNew: !solvedBefore.has(k) });
      if (firstOk === 0) oneShots++;
      if (wrong > 0 && (!painful || wrong > painful.wrongAttempts)) {
        const t0 = list[0].creationTimeSeconds;
        painful = {
          ...problemRef(s),
          wrongAttempts: wrong,
          tries: firstOk + 1,
          spanSeconds: s.creationTimeSeconds - t0,
          verdicts: list.slice(0, firstOk + 1).map((x) => x.verdict),
        };
      }
    } else if (wrong > 0 && (!nemesis || wrong > nemesis.wrongAttempts)) {
      nemesis = {
        ...problemRef(list[0]),
        wrongAttempts: wrong,
        verdicts: list.map((x) => x.verdict).slice(-12),
      };
    }
  }
  const solvedCount = solvedProblems.length;

  // ---------- difficulty ----------
  const rated = solvedProblems.filter((p) => p.sub.problem.rating);
  const histo = new Map();
  for (const p of rated) histo.set(p.sub.problem.rating, (histo.get(p.sub.problem.rating) || 0) + 1);
  const ratingsSeen = [...histo.keys()].sort((a, b) => a - b);
  const difficulty = {
    histogram: ratingsSeen.length
      ? Array.from({ length: (ratingsSeen.at(-1) - ratingsSeen[0]) / 100 + 1 }, (_, i) => {
          const r = ratingsSeen[0] + i * 100;
          return { rating: r, count: histo.get(r) || 0, color: rankOf(r).color };
        })
      : [],
    average: rated.length ? Math.round(rated.reduce((a, p) => a + p.sub.problem.rating, 0) / rated.length) : null,
    ratedCount: rated.length,
    hardest: null,
  };
  if (rated.length) {
    const h = rated.reduce((best, p) =>
      p.sub.problem.rating > best.sub.problem.rating ||
      (p.sub.problem.rating === best.sub.problem.rating && p.sub.creationTimeSeconds > best.sub.creationTimeSeconds)
        ? p
        : best
    );
    difficulty.hardest = {
      ...problemRef(h.sub),
      date: clock(h.sub.creationTimeSeconds).date,
      inContest: h.sub.author.participantType === 'CONTESTANT',
    };
  }

  // ---------- tags ----------
  const tagCounts = new Map();
  for (const p of solvedProblems)
    for (const t of p.sub.problem.tags || []) if (!t.startsWith('*')) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  const tags = {
    top: sortedEntries(tagCounts).slice(0, 8).map(([tag, count]) => ({ tag, count })),
    distinct: tagCounts.size,
    all: Object.fromEntries(tagCounts),
  };

  // ---------- calendar ----------
  const dayMap = new Map();
  for (const s of subs) {
    const d = clock(s.creationTimeSeconds).date;
    const e = dayMap.get(d) || { date: d, submissions: 0, solved: 0 };
    e.submissions++;
    dayMap.set(d, e);
  }
  for (const p of solvedProblems) {
    const d = clock(p.sub.creationTimeSeconds).date;
    dayMap.get(d).solved++;
  }
  const days = [...dayMap.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  let longest = { length: 0, from: null, to: null };
  let cur = { length: 0, from: null, to: null };
  let prev = null;
  for (const d of days) {
    if (prev && dayAdd(prev, 1) === d.date) {
      cur.length++;
      cur.to = d.date;
    } else cur = { length: 1, from: d.date, to: d.date };
    if (cur.length > longest.length) longest = { ...cur };
    prev = d.date;
  }
  const busiest = days.reduce((b, d) => (!b || d.submissions > b.submissions ? d : b), null);
  const months = Array.from({ length: 12 }, () => ({ submissions: 0, solved: 0 }));
  for (const s of subs) months[clock(s.creationTimeSeconds).month - 1].submissions++;
  for (const p of solvedProblems) months[clock(p.sub.creationTimeSeconds).month - 1].solved++;
  const weekdayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const wd = countBy(subs, (s) => clock(s.creationTimeSeconds).weekday);
  const weekdays = weekdayOrder.map((d) => ({ day: d, count: wd.get(d) || 0 }));
  const calendar = {
    days,
    activeDays: days.length,
    longestStreak: longest,
    busiestDay: busiest,
    months,
    bestMonth: months.reduce((b, m, i) => (m.submissions > months[b].submissions ? i : b), 0),
    weekdays,
    favoriteWeekday: weekdays.reduce((b, d) => (d.count > b.count ? d : b), weekdays[0]).day,
  };

  // ---------- clock ----------
  const hours = Array(24).fill(0);
  for (const s of subs) hours[clock(s.creationTimeSeconds).hour]++;
  const peakHour = hours.reduce((b, c, i) => (c > hours[b] ? i : b), 0);
  const periods = TIME_OF_DAY.map((p) => {
    let c = 0;
    for (let h = p.from; h <= p.to; h++) c += hours[h];
    return { ...p, count: c, share: subs.length ? c / subs.length : 0 };
  });
  const topPeriod = periods.reduce((b, p) => (p.count > b.count ? p : b), periods[0]);
  const timeOfDay = { hours, peakHour, periods, persona: topPeriod.label, period: topPeriod.key };

  // ---------- languages ----------
  const fam = sortedEntries(countBy(subs, (s) => langFamily(s.programmingLanguage)));
  const exact = sortedEntries(countBy(subs, (s) => s.programmingLanguage));
  const languages = {
    families: fam.map(([name, count]) => ({ name, count, share: count / (subs.length || 1) })),
    topExact: exact.length ? exact[0][0] : null,
    distinctExact: exact.length,
  };

  // ---------- rating ----------
  const yr = ratingHist.filter((r) => clock(r.ratingUpdateTimeSeconds).year === year);
  const before = ratingHist.filter((r) => clock(r.ratingUpdateTimeSeconds).year < year);
  let ratingStats = null;
  if (yr.length) {
    const start = before.length ? before.at(-1).newRating : yr[0].oldRating;
    const enriched = yr.map((r) => ({
      contestId: r.contestId,
      name: r.contestName,
      rank: r.rank,
      oldRating: r.oldRating,
      newRating: r.newRating,
      delta: r.newRating - r.oldRating,
      date: clock(r.ratingUpdateTimeSeconds).date,
      division: division(r.contestName),
    }));
    const best = enriched.reduce((b, r) => (r.delta > b.delta ? r : b));
    const worst = enriched.reduce((b, r) => (r.delta < b.delta ? r : b));
    const bestRank = enriched.reduce((b, r) => (r.rank < b.rank ? r : b));
    const peak = enriched.reduce((b, r) => (r.newRating > b.newRating ? r : b));
    const end = enriched.at(-1).newRating;
    ratingStats = {
      start,
      end,
      change: end - start,
      peak: { rating: peak.newRating, date: peak.date, contest: peak.name },
      startRank: rankOf(before.length ? start : null),
      endRank: rankOf(end),
      peakRank: rankOf(peak.newRating),
      best,
      worst: worst.delta < 0 ? worst : null,
      bestRank,
      contests: enriched,
      allTimeHighThisYear: peak.newRating >= Math.max(...ratingHist.map((r) => r.newRating)),
      divisions: sortedEntries(countBy(enriched, (r) => r.division)).map(([name, count]) => ({ name, count })),
      positiveCount: enriched.filter((r) => r.delta > 0).length,
    };
  }

  // ---------- contests (participation) ----------
  const partSet = { CONTESTANT: new Set(), OUT_OF_COMPETITION: new Set(), VIRTUAL: new Set(), PRACTICE: new Set() };
  for (const s of subs) {
    const t = s.author.participantType;
    if (partSet[t] && s.contestId != null) partSet[t].add(s.contestId);
  }
  const contests = {
    rated: yr.length,
    live: new Set([...partSet.CONTESTANT, ...partSet.OUT_OF_COMPETITION]).size,
    unofficial: partSet.OUT_OF_COMPETITION.size,
    virtual: partSet.VIRTUAL.size,
    practiceContests: partSet.PRACTICE.size,
    submissionsByType: Object.fromEntries(
      sortedEntries(countBy(subs, (s) => s.author.participantType)).map(([k, v]) => [k, v])
    ),
  };

  // ---------- speed ----------
  let fastest = null;
  let lateSave = null;
  for (const s of subs) {
    if (s.verdict !== 'OK' || s.author.participantType !== 'CONTESTANT') continue;
    if (s.relativeTimeSeconds == null || s.relativeTimeSeconds >= 2147483647) continue;
    if (!fastest || s.relativeTimeSeconds < fastest.seconds)
      fastest = {
        ...problemRef(s),
        seconds: s.relativeTimeSeconds,
        contestName: contestNames.get(s.contestId) || `Contest ${s.contestId}`,
      };
    if (!lateSave || s.relativeTimeSeconds > lateSave.seconds)
      lateSave = {
        ...problemRef(s),
        seconds: s.relativeTimeSeconds,
        contestName: contestNames.get(s.contestId) || `Contest ${s.contestId}`,
      };
  }
  const okSubs = subs.filter((s) => s.verdict === 'OK' && s.timeConsumedMillis != null);
  const quickest = okSubs.length
    ? okSubs.reduce((b, s) => (s.timeConsumedMillis < b.timeConsumedMillis ? s : b))
    : null;
  const speed = {
    fastestInContest: fastest,
    latestInContest: lateSave,
    avgRuntimeMs: okSubs.length ? Math.round(okSubs.reduce((a, s) => a + s.timeConsumedMillis, 0) / okSubs.length) : null,
    totalRuntimeMs: subs.reduce((a, s) => a + (s.timeConsumedMillis || 0), 0),
    peakMemoryMb: subs.length ? Math.round(Math.max(...subs.map((s) => s.memoryConsumedBytes || 0)) / 1048576) : 0,
    quickestRunMs: quickest ? quickest.timeConsumedMillis : null,
  };

  // ---------- blogs ----------
  const yb = (blogs || []).filter((b) => clock(b.creationTimeSeconds).year === year);
  const stripTags = (h) => (h || '').replace(/<[^>]*>/g, '').trim();
  const blogStats = {
    count: yb.length,
    totalVotes: yb.reduce((a, b) => a + (b.rating || 0), 0),
    top: yb.length
      ? (() => {
          const b = yb.reduce((x, y) => ((y.rating || 0) > (x.rating || 0) ? y : x));
          return { title: stripTags(b.title), rating: b.rating || 0, url: `https://codeforces.com/blog/entry/${b.id}` };
        })()
      : null,
  };

  // ---------- comparison with previous year ----------
  const thisBasic = basicYear(allSubs, ratingHist, year, clock);
  const prevBasic = basicYear(allSubs, ratingHist, year - 1, clock);
  const comparison = prevBasic.submissions || prevBasic.ratedContests ? { current: thisBasic, previous: prevBasic } : null;

  // ---------- contest moments ----------
  const ratingAt = (ts) => {
    let r = null;
    for (const h of ratingHist) {
      if (h.ratingUpdateTimeSeconds <= ts) r = h.newRating;
      else break;
    }
    return r;
  };
  let upset = null;
  const liveSolved = new Map(); // contestId -> Set(index)
  for (const s of subs) {
    if (s.verdict !== 'OK' || s.author.participantType !== 'CONTESTANT') continue;
    if (!liveSolved.has(s.contestId)) liveSolved.set(s.contestId, new Set());
    liveSolved.get(s.contestId).add(s.problem.index);
    const pr = s.problem.rating;
    const mine = ratingAt(s.creationTimeSeconds);
    if (pr && mine != null && (!upset || pr - mine > upset.gap))
      upset = { ...problemRef(s), gap: pr - mine, myRating: mine, contestName: contestNames.get(s.contestId) || `Contest ${s.contestId}` };
  }
  if (upset && upset.gap <= 0) upset = null;
  const fullClears = [];
  if (problemCounts)
    for (const [cid, set] of liveSolved) {
      const n = problemCounts[cid];
      if (n && set.size >= n) fullClears.push({ contestId: cid, name: contestNames.get(cid) || `Contest ${cid}`, problems: n });
    }

  // ---------- highlights ----------
  const highlights = [];
  const firstAc = subs.find((s) => s.verdict === 'OK');
  if (firstAc) highlights.push({ type: 'firstAc', date: clock(firstAc.creationTimeSeconds).date, problem: problemRef(firstAc) });
  for (const mark of [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 100]) {
    const s = allSubs[mark - 1];
    if (s && clock(s.creationTimeSeconds).year === year) {
      highlights.push({ type: 'milestone', n: mark, date: clock(s.creationTimeSeconds).date, verdict: s.verdict, problem: problemRef(s) });
      break;
    }
  }
  // latest-night accept: the AC between 00:00 and 05:59 closest to dawn
  let owl = null;
  for (const s of subs) {
    if (s.verdict !== 'OK') continue;
    const c = clock(s.creationTimeSeconds);
    if (c.hour >= 6) continue;
    const mins = c.hour * 60 + c.minute;
    if (!owl || mins > owl.mins) owl = { mins, time: `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`, date: c.date, problem: problemRef(s) };
  }
  if (owl) highlights.push({ type: 'nightOwl', ...owl });
  const bestDay = [...dayMap.values()].reduce((b, d) => (!b || d.solved > b.solved ? d : b), null);
  if (bestDay && bestDay.solved >= 3) highlights.push({ type: 'bestDay', date: bestDay.date, solved: bestDay.solved });
  const wa1 = subs.filter((s) => s.verdict === 'WRONG_ANSWER' && s.passedTestCount === 0).length;
  if (wa1 >= 3) highlights.push({ type: 'wa1', count: wa1 });
  // first time ever reaching a rank this year
  const rankIdx = (r) => RANKS.length - 1 - RANKS.findIndex(([min]) => r >= min);
  let bestEver = -1;
  for (const h of ratingHist) {
    const idx = rankIdx(h.newRating);
    const c = clock(h.ratingUpdateTimeSeconds);
    if (idx > bestEver) {
      if (c.year === year && bestEver >= 0) highlights.push({ type: 'rankUp', date: c.date, rank: rankOf(h.newRating).title, color: rankOf(h.newRating).color, rating: h.newRating, contest: h.contestName });
      bestEver = idx;
    }
  }
  // revenge: failed live in a contest, solved later in practice
  const failedLive = new Map();
  for (const s of subs) {
    if (s.author.participantType !== 'CONTESTANT') continue;
    const k = problemKey(s);
    if (s.verdict === 'OK') failedLive.delete(k);
    else if (!(liveSolved.get(s.contestId) || new Set()).has(s.problem.index)) failedLive.set(k, s);
  }
  const revenge = [];
  for (const [k, s0] of failedLive) {
    const later = subs.find((s) => problemKey(s) === k && s.verdict === 'OK' && s.author.participantType === 'PRACTICE' && s.creationTimeSeconds > s0.creationTimeSeconds);
    if (later) revenge.push(problemRef(later));
  }
  if (revenge.length) {
    revenge.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    highlights.push({ type: 'revenge', count: revenge.length, example: revenge[0] });
  }
  if (fullClears.length) highlights.push({ type: 'fullClear', count: fullClears.length, example: fullClears[0] });

  // ---------- archetype ----------
  const topTag = tags.top[0]?.tag;
  const [noun, blurb] = ARCHETYPES[topTag] || ['Problem Solver', 'You don\'t pick favorites. Any problem, any day.'];
  const traits = [];
  const acRate = subs.length ? accepted / subs.length : 0;
  if (fastest && fastest.seconds < 300) traits.push('Lightning fingers');
  if (longest.length >= 7) traits.push('Streak keeper');
  if (acRate >= 0.6 && subs.length >= 20) traits.push('Sniper accuracy');
  if (acRate < 0.4 && subs.length >= 20) traits.push('Never gives up');
  if (ratingStats && ratingStats.change >= 100) traits.push('Rising star');
  if (contests.rated >= 24) traits.push('Contest addict');
  if (calendar.favoriteWeekday === 'Sat' || calendar.favoriteWeekday === 'Sun') traits.push('Weekend warrior');
  if (difficulty.hardest && difficulty.hardest.rating >= (ratingStats?.peak.rating ?? 9999) + 200) traits.push('Punches above weight');
  if (vc.TIME_LIMIT_EXCEEDED >= 10) traits.push('TLE collector');
  if (languages.families.length >= 3) traits.push('Polyglot');
  if (traits.length < 3) traits.push(`${calendar.favoriteWeekday} person`);
  const archetype = {
    title: `The ${topPeriod.prefix} ${noun}`,
    blurb,
    topTag: topTag || null,
    traits: traits.slice(0, 4),
  };

  return {
    year,
    timezone: tz,
    generatedAt: new Date().toISOString(),
    profile,
    totals: {
      submissions: subs.length,
      accepted,
      acceptanceRate: subs.length ? accepted / subs.length : 0,
      solved: solvedCount,
      newSolved: solvedProblems.filter((p) => p.isNew).length,
      oneShots,
      oneShotRate: solvedCount ? oneShots / solvedCount : 0,
      attempted: byProblem.size,
    },
    verdicts: verdictCounts,
    painful,
    nemesis,
    difficulty,
    tags,
    calendar,
    timeOfDay,
    languages,
    rating: ratingStats,
    contests,
    speed,
    blogs: blogStats,
    comparison,
    archetype,
    upset,
    fullClears,
    highlights,
    metrics: {
      submissions: subs.length,
      solved: solvedCount,
      acceptanceRate: subs.length ? accepted / subs.length : null,
      oneShotRate: solvedCount ? oneShots / solvedCount : null,
      activeDays: days.length,
      longestStreak: longest.length,
      avgDifficulty: difficulty.average,
      hardest: difficulty.hardest ? difficulty.hardest.rating : null,
      ratedContests: yr.length,
      ratingChange: ratingStats ? ratingStats.change : null,
      fastestSeconds: fastest ? fastest.seconds : null,
    },
  };
}

const api = { compute, rankOf };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.CFStats = api;
})(typeof self !== 'undefined' ? self : this);
