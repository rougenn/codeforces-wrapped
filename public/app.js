(() => {
  'use strict';

  // ------------------------------------------------------------------ utils
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmtN = (n) => Number(n || 0).toLocaleString('en-US');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtDate = (d) => (d ? `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}` : '');
  const pct = (x) => Math.round((x || 0) * 100) + '%';
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  const plural = (n, w, ws = w + 's') => `${fmtN(n)} ${n === 1 ? w : ws}`;
  const fmtDur = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(sec).padStart(2, '0')}`;
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const probName = (p) => `${esc(p.index)}. ${esc(p.name)}`;
  const probLink = (p, cls = 'link') => (p.url ? `<a class="${cls}" href="${esc(p.url)}" target="_blank" rel="noopener">${probName(p)}</a>` : probName(p));
  // masked line reveal
  const m = (html, d = 0) => `<span class="m"><span style="--d:${d}s">${html}</span></span>`;
  const count = (n, fmt = '') => `<span data-count="${n}" data-fmt="${fmt}">0</span>`;

  // ------------------------------------------------------------------ themes
  const T = {
    violet: { bg: '#6b3bff', fg: '#fff4e4', ac: '#ffd84a', ac2: '#ff9bd2' },
    tomato: { bg: '#ff5a3c', fg: '#15111f', ac: '#fff4e4', ac2: '#3b0f4f' },
    ink: { bg: '#15111f', fg: '#fff4e4', ac: '#ffd84a', ac2: '#ff5a3c' },
    butter: { bg: '#ffd84a', fg: '#15111f', ac: '#6b3bff', ac2: '#ff5a3c' },
    cobalt: { bg: '#1c2cf0', fg: '#fff4e4', ac: '#ffd84a', ac2: '#ff9bd2' },
    pink: { bg: '#ff9bd2', fg: '#15111f', ac: '#1c2cf0', ac2: '#ff5a3c' },
    sky: { bg: '#7fd4ff', fg: '#15111f', ac: '#ff5a3c', ac2: '#6b3bff' },
    cream: { bg: '#fff4e4', fg: '#15111f', ac: '#6b3bff', ac2: '#ff5a3c' },
    plum: { bg: '#3b0f4f', fg: '#fff4e4', ac: '#ffb38a', ac2: '#7fd4ff' },
    peach: { bg: '#ffb38a', fg: '#3b0f4f', ac: '#1c2cf0', ac2: '#ff5a3c' },
  };

  // ------------------------------------------------------------------ shapes
  const starPath = (n, inner = 0.55) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? 50 * inner : 50;
      const a = (Math.PI * i) / n - Math.PI / 2;
      d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  };
  const SHAPES = {
    star: (c, o) => `<svg viewBox="0 0 100 100"><path d="${starPath(o.n || 12, o.inner || 0.72)}" fill="${c}"/></svg>`,
    spark: (c) => `<svg viewBox="0 0 100 100"><path d="M50 0 C54 38 62 46 100 50 C62 54 54 62 50 100 C46 62 38 54 0 50 C38 46 46 38 50 0Z" fill="${c}"/></svg>`,
    flower: (c) =>
      `<svg viewBox="0 0 100 100">${[0, 60, 120, 180, 240, 300]
        .map((a) => `<circle cx="${50 + 24 * Math.cos((a * Math.PI) / 180)}" cy="${50 + 24 * Math.sin((a * Math.PI) / 180)}" r="22" fill="${c}"/>`)
        .join('')}<circle cx="50" cy="50" r="22" fill="${c}"/></svg>`,
    ring: (c, o) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${46 - (o.w || 8) / 2}" fill="none" stroke="${c}" stroke-width="${o.w || 8}"/></svg>`,
    dot: (c) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${c}"/></svg>`,
    squiggle: (c) =>
      `<svg viewBox="0 0 200 60"><path d="M5 30 Q 25 0 45 30 T 85 30 T 125 30 T 165 30 T 205 30" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/></svg>`,
    half: (c) => `<svg viewBox="0 0 100 50"><path d="M0 50 A50 50 0 0 1 100 50Z" fill="${c}"/></svg>`,
    stripes: (c) =>
      `<svg viewBox="0 0 100 100">${[0, 1, 2, 3, 4].map((i) => `<rect x="0" y="${i * 21}" width="100" height="11" rx="5.5" fill="${c}"/>`).join('')}</svg>`,
  };
  // items: [type, color, leftPct, topPct, sizeCqw, classes, delay, opts]
  const decor = (items) =>
    `<div class="decor">${items
      .map(([type, c, x, y, w, cls = '', d = 0.1, o = {}]) => {
        const style = `left:${x}%;top:${y}%;width:${w}cqw;height:${type === 'squiggle' ? w * 0.3 : type === 'half' ? w / 2 : w}cqw;--d:${d}s;${o.style || ''}`;
        return `<div class="shape shape-in" style="${style}"><div class="shape ${cls}" style="inset:0;--sp:${o.sp || 18}s;--fl:${o.fl || 5}s">${SHAPES[type](c, o)}</div></div>`;
      })
      .join('')}</div>`;
  const band = (words, { top = null, bottom = null, bg, fg, rot = -4, rev = false }) => {
    const txt = Array(10).fill(words.map((w) => `<span>${esc(w)}</span>`).join('')).join('');
    const pos = top != null ? `top:${top}%` : `bottom:${bottom}%`;
    return `<div class="band ${rev ? 'rev' : ''}" style="${pos};background:${bg};color:${fg};transform:rotate(${rot}deg)"><div>${txt}</div></div>`;
  };

  // ------------------------------------------------------------------ slides
  function buildSlides(D) {
    const S = [];
    const p = D.profile;
    const t = D.totals;
    const y = D.year;

    // 1. intro
    S.push({
      theme: 'violet',
      cls: 'center',
      html: () => `
        ${decor([
          ['flower', T.violet.ac2, -18, 70, 60, 'spin', 0.3, { sp: 30 }],
          ['ring', T.violet.ac, 70, 8, 34, 'float', 0.5, { w: 10 }],
          ['spark', T.violet.fg, 78, 72, 14, 'spin rev', 0.8, { sp: 9 }],
          ['squiggle', T.violet.ac, 4, 14, 30, 'float', 0.6],
        ])}
        <div class="content" style="text-align:center;align-items:center">
          <div class="avatar-wrap pop" style="--d:.15s;--rc:${esc(p.rankColor)}">
            <div class="star spin" style="--sp:24s">${SHAPES.star(T.violet.ac, { n: 14, inner: 0.78 })}</div>
            ${p.avatar ? `<img class="avatar" src="${esc(p.avatar)}" alt="" />` : ''}
          </div>
          <div class="${p.handle.length > 10 ? 'h2' : 'h1'}" style="word-break:break-all">${m('Hey,', 0.35)}${m(esc(p.handle), 0.5)}</div>
          <div class="p rv" style="--d:.9s">Let's rewind your <b class="ac">${y}</b> on Codeforces.</div>
          <div class="pill rv" style="--d:1.1s;--rc:${esc(p.rankColor)}"><span class="dot"></span>${esc(p.rank)}${p.rating != null ? ` · ${p.rating}` : ''}</div>
          ${p.yearsOnCf > 0 ? `<div class="small rv" style="--d:1.3s">on Codeforces since ${p.registrationYear} · ${plural(p.yearsOnCf, 'year')} strong</div>` : ''}
        </div>`,
    });

    const hasActivity = t.submissions > 0 || D.rating;
    if (!hasActivity) {
      S.push({
        theme: 'ink',
        cls: 'center',
        duration: Infinity,
        html: () => `
          ${decor([['half', T.ink.ac2, 10, 78, 80, 'float', 0.3], ['spark', T.ink.ac, 72, 14, 18, 'spin', 0.5, { sp: 10 }]])}
          <div class="content">
            <div class="eyebrow rv">${y}</div>
            <div class="h1">${m('Quiet', 0.2)}${m('year.', 0.35)}</div>
            <div class="p rv" style="--d:.7s">No submissions in ${y}. Every legend has an off-season, and the next contest is always around the corner.</div>
            <div class="actions rv" style="--d:1s"><button class="btn" data-act="restart">Try another handle</button></div>
          </div>`,
      });
      return S;
    }

    // 2. submissions + verdicts
    if (t.submissions > 0) {
      const top = D.verdicts.slice(0, 5);
      const max = Math.max(...top.map((v) => v.count));
      S.push({
        theme: 'tomato',
        html: () => `
          ${decor([
            ['star', T.tomato.fg, 66, 9, 40, 'spin', 0.2, { n: 10, inner: 0.6, sp: 20 }],
            ['dot', T.tomato.ac, -10, 48, 22, 'float', 0.4],
          ])}
          ${band(['SUBMIT', '★', 'SUBMIT', '★', 'SUBMIT', '★'], { bottom: 4, bg: T.tomato.fg, fg: T.tomato.bg, rot: -5 })}
          <div class="content">
            <div class="eyebrow rv">Submit button status: abused</div>
            <div class="h2">${m('You hit submit', 0.15)}</div>
            <div class="big xl">${m(count(t.submissions), 0.35)}</div>
            <div class="h2">${m('times.', 0.55)}</div>
            <div class="p rv" style="--d:1s">That's ${(t.submissions / Math.max(1, D.calendar.activeDays)).toFixed(1)} per active day. The judge knows you by name.</div>
            <div class="vbars">
              ${top
                .map(
                  (v, i) => `<div class="vrow rv" style="--d:${1.2 + i * 0.12}s">
                    <span>${esc(v.label)}</span>
                    <span class="track"><span class="fill ${v.verdict === 'OK' ? 'ac' : ''}" style="--w:${(v.count / max) * 100}%;--d:${1.3 + i * 0.12}s"></span></span>
                    <span class="n">${fmtN(v.count)}</span></div>`
                )
                .join('')}
            </div>
          </div>`,
      });
    }

    // 3. solved
    if (t.solved > 0) {
      const C = 2 * Math.PI * 42;
      S.push({
        theme: 'cobalt',
        html: () => `
          ${decor([
            ['spark', T.cobalt.ac, 76, 10, 18, 'spin', 0.3, { sp: 8 }],
            ['spark', T.cobalt.ac2, 8, 52, 10, 'spin rev', 0.6, { sp: 6 }],
            ['stripes', T.cobalt.ac2, 74, 78, 34, 'float', 0.4],
          ])}
          <div class="content">
            <div class="eyebrow rv">Accepted</div>
            <div class="big">${m(count(t.solved), 0.15)}</div>
            <div class="h2">${m('problems', 0.3)}${m('went green.', 0.42)}</div>
            <div class="ring-wrap rv" style="--d:.5s">
              <svg viewBox="0 0 100 100"><circle class="ring-bg" cx="50" cy="50" r="42" fill="none" stroke-width="9"/>
              <circle class="ring-fg" cx="50" cy="50" r="42" fill="none" stroke-width="9" style="--c:${C};--off:${C * (1 - t.acceptanceRate)}"/></svg>
              <div class="ring-label"><b>${count(Math.round(t.acceptanceRate * 100), '%')}</b><span>acceptance</span></div>
            </div>
            <div class="stats">
              <div class="stat ac rv" style="--d:1.2s"><b>${fmtN(t.oneShots)}</b><span>solved on the first try (${pct(t.oneShotRate)})</span></div>
              <div class="stat rv" style="--d:1.35s"><b>${fmtN(t.newSolved)}</b><span>never solved before</span></div>
            </div>
          </div>`,
      });
    }

    // 4. calendar
    if (D.calendar.activeDays > 0) {
      const c = D.calendar;
      S.push({
        theme: 'ink',
        html: () => {
          const map = new Map(c.days.map((d) => [d.date, d.submissions]));
          const max = Math.max(...c.days.map((d) => d.submissions));
          const jan1 = new Date(Date.UTC(y, 0, 1));
          const pad = (jan1.getUTCDay() + 6) % 7; // Monday first
          const cells = [];
          for (let i = 0; i < pad; i++) cells.push('<i class="pad"></i>');
          for (let d = new Date(jan1); d.getUTCFullYear() === y; d.setUTCDate(d.getUTCDate() + 1)) {
            const key = d.toISOString().slice(0, 10);
            const v = map.get(key) || 0;
            const lvl = !v ? '' : v >= max * 0.75 ? 'l4' : v >= max * 0.4 ? 'l3' : v >= max * 0.15 ? 'l2' : 'l1';
            const col = Math.floor((cells.length) / 7);
            cells.push(`<i class="${lvl}" style="--d:${(0.5 + col * 0.018).toFixed(3)}s" title="${key}: ${v}"></i>`);
          }
          return `
          ${decor([['half', T.ink.ac2, 56, 86, 60, 'float', 0.3, { fl: 6 }], ['ring', T.ink.ac, -12, 4, 30, 'float', 0.2, { w: 6 }]])}
          <div class="content">
            <div class="eyebrow rv">Consistency</div>
            <div class="h2">${m('You showed up', 0.15)}${m(`on <span class="ac">${count(c.activeDays)}</span> days.`, 0.3)}</div>
            <div class="rv" style="--d:.4s">
              <div class="heat">${cells.join('')}</div>
              <div class="months">${MONTHS.map((x) => `<span>${x[0]}</span>`).join('')}</div>
            </div>
            <div class="stats">
              <div class="stat ac rv" style="--d:1.4s"><b>${plural(c.longestStreak.length, 'day')}</b><span>longest streak${c.longestStreak.length > 1 ? `<br>${fmtDate(c.longestStreak.from)} – ${fmtDate(c.longestStreak.to)}` : ''}</span></div>
              <div class="stat rv" style="--d:1.55s"><b>${fmtDate(c.busiestDay.date)}</b><span>busiest day<br>${plural(c.busiestDay.submissions, 'submission')}</span></div>
              <div class="stat rv" style="--d:1.7s"><b>${MONTHS_LONG[c.bestMonth]}</b><span>your hottest month</span></div>
              <div class="stat rv" style="--d:1.85s"><b>${c.favoriteWeekday}</b><span>favorite day of the week</span></div>
            </div>
          </div>`;
        },
      });
    }

    // 5. time of day
    if (t.submissions > 0) {
      const tod = D.timeOfDay;
      S.push({
        theme: 'plum',
        html: () => {
          const max = Math.max(...tod.hours, 1);
          const bars = tod.hours
            .map((v, h) => {
              const len = 2 + 22 * (v / max);
              return `<g transform="rotate(${h * 15} 50 50)"><g class="hbar ${h === tod.peakHour ? 'peak' : ''}" style="--d:${0.4 + h * 0.04}s">
                <line x1="50" y1="${50 - 21}" x2="50" y2="${50 - 21 - len}" stroke-width="3.2"/></g></g>`;
            })
            .join('');
          const labels = [0, 6, 12, 18]
            .map((h) => {
              const a = ((h * 15 - 90) * Math.PI) / 180;
              return `<text x="${50 + 17 * Math.cos(a)}" y="${50 + 17 * Math.sin(a) + 1.4}" text-anchor="middle">${String(h).padStart(2, '0')}</text>`;
            })
            .join('');
          return `
          <style>.clock .hbar{transform:scale(.15);opacity:0;transition:transform .9s var(--bounce),opacity .4s;transition-delay:var(--d)}.active .clock .hbar{transform:none;opacity:1}</style>
          ${decor([['star', T.plum.ac2, 74, 6, 26, 'spin', 0.2, { n: 8, inner: 0.45, sp: 16 }], ['dot', T.plum.ac, -8, 80, 26, 'float', 0.4]])}
          <div class="content">
            <div class="eyebrow rv">Peak hours</div>
            <div class="h2">${m("You're a", 0.15)}${m(`<span class="ac">${esc(tod.persona)}.</span>`, 0.3)}</div>
            <div class="clock rv" style="--d:.3s">
              <svg viewBox="0 0 100 100">${bars}${labels}</svg>
              <div class="clock-center"><b>${String(tod.peakHour).padStart(2, '0')}:00</b><span>peak hour</span></div>
            </div>
            <div class="chips rv" style="--d:1.5s">
              ${tod.periods.map((x) => `<span class="chip ${x.key === tod.period ? 'fill' : ''}">${x.key} ${pct(x.share)}</span>`).join('')}
            </div>
            <div class="small rv" style="--d:1.7s">Times shown in ${esc(D.timezone)}.</div>
          </div>`;
        },
      });
    }

    // 6. tags
    if (D.tags.top.length) {
      const top = D.tags.top.slice(0, 5);
      S.push({
        theme: 'butter',
        html: () => `
          ${decor([['flower', T.butter.ac2, 70, 2, 34, 'spin', 0.2, { sp: 26 }], ['squiggle', T.butter.ac, -6, 88, 46, 'float', 0.5]])}
          <div class="content">
            <div class="eyebrow rv">Heavy rotation</div>
            <div class="h2">${m('Your top tags', 0.15)}${m('on repeat.', 0.3)}</div>
            <div class="toplist">
              ${top
                .map(
                  (x, i) => `<div class="toprow from-right" style="--d:${0.6 + i * 0.18}s">
                  <span class="rk">${i + 1}</span><span class="nm">${esc(x.tag)}</span><span class="ct">${fmtN(x.count)}</span></div>`
                )
                .join('')}
            </div>
            <div class="small rv" style="--d:1.8s">You touched ${plural(D.tags.distinct, 'different tag')} this year.</div>
          </div>`,
      });
    }

    // 7. difficulty histogram
    if (D.difficulty.histogram.length) {
      const hs = D.difficulty.histogram;
      const max = Math.max(...hs.map((h) => h.count));
      S.push({
        theme: 'cream',
        html: () => `
          ${decor([['star', T.cream.ac2, 76, 6, 22, 'spin', 0.2, { n: 6, inner: 0.5, sp: 12 }], ['ring', T.cream.ac, -14, 72, 40, 'float', 0.4, { w: 4 }]])}
          <div class="content">
            <div class="eyebrow rv">Difficulty curve</div>
            <div class="h2">${m('Your average', 0.15)}${m(`problem: <span class="ac">${count(D.difficulty.average)}</span>`, 0.3)}</div>
            <div>
              <div class="histo">
                ${hs
                  .map(
                    (h, i) => `<div class="col" title="${h.rating}: ${h.count}"><div class="b" style="height:${(h.count / max) * 100}%;--c:${h.color};--d:${0.5 + i * 0.04}s"></div></div>`
                  )
                  .join('')}
              </div>
              <div class="histo-axis"><span>${hs[0].rating}</span><span>${hs[hs.length - 1].rating}</span></div>
            </div>
            <div class="p rv" style="--d:1.4s">${plural(D.difficulty.ratedCount, 'rated problem')} solved, colored by the rank it takes to call them easy.</div>
          </div>`,
      });
    }

    // 8. hardest solve
    if (D.difficulty.hardest) {
      const h = D.difficulty.hardest;
      S.push({
        theme: 'sky',
        html: () => `
          ${decor([
            ['half', T.sky.ac2, 0, 90, 100, '', 0.2],
            ['spark', T.sky.ac, 72, 14, 20, 'spin', 0.6, { sp: 7 }],
            ['spark', T.sky.fg, 12, 34, 8, 'spin rev', 0.9, { sp: 5 }],
          ])}
          <div class="content">
            <div class="eyebrow rv">The summit</div>
            <div class="h2">${m('Your hardest', 0.15)}${m('solve was rated', 0.28)}</div>
            <div class="big xl zoom" style="--d:.6s">${h.rating}</div>
            <div class="card rv" style="--d:1.2s">
              <div class="k">${fmtDate(h.date)}${h.inContest ? ' · solved live in contest' : ''}</div>
              <div class="t" style="font-size:5.4cqw;font-weight:800">${probLink(h)}</div>
              <div class="chips" style="margin-top:.6cqh">${h.tags.filter((x) => !x.startsWith('*')).slice(0, 4).map((x) => `<span class="small">#${esc(x.replace(/ /g, ''))}</span>`).join('')}</div>
            </div>
          </div>`,
      });
    }

    // 9. contests
    const ct = D.contests;
    if (ct.live + ct.virtual > 0) {
      const divs = D.rating?.divisions || [];
      S.push({
        theme: 'pink',
        html: () => `
          ${decor([['star', T.pink.ac, 64, 4, 44, 'spin', 0.2, { n: 16, inner: 0.8, sp: 22 }], ['dot', T.pink.ac2, -6, 86, 18, 'float', 0.5]])}
          ${band(['ARENA', '●', 'GLHF', '●', 'ARENA', '●', 'GLHF', '●'], { top: 54, bg: T.pink.ac, fg: T.pink.bg, rot: 4, rev: true })}
          <div class="content">
            <div class="eyebrow rv">Arena</div>
            <div class="big">${m(count(ct.live), 0.15)}</div>
            <div class="h2">${m('contests,', 0.3)}${m('fought live.', 0.42)}</div>
            <div style="height:9cqh"></div>
            <div class="stats">
              <div class="stat rv" style="--d:1s"><b>${fmtN(ct.rated)}</b><span>rated</span></div>
              <div class="stat rv" style="--d:1.1s"><b>${fmtN(ct.virtual)}</b><span>virtual</span></div>
              <div class="stat rv" style="--d:1.2s"><b>${fmtN(ct.unofficial)}</b><span>out of competition</span></div>
              <div class="stat rv" style="--d:1.3s"><b>${fmtN(ct.practiceContests)}</b><span>contests upsolved</span></div>
            </div>
            ${divs.length ? `<div class="chips rv" style="--d:1.5s">${divs.map((d) => `<span class="chip">${esc(d.name)} × ${d.count}</span>`).join('')}</div>` : ''}
          </div>`,
      });
    }

    // 10. rating journey
    if (D.rating) {
      const r = D.rating;
      S.push({
        theme: 'ink',
        html: () => {
          const pts = [{ x: 0, r: r.start }].concat(
            r.contests.map((c) => {
              const d = new Date(c.date + 'T12:00:00Z');
              const start = Date.UTC(y, 0, 1), end = Date.UTC(y + 1, 0, 1);
              return { x: ((d - start) / (end - start)) * 100, r: c.newRating, peak: c.newRating === r.peak.rating };
            })
          );
          const lo = Math.min(...pts.map((p) => p.r)) - 60, hi = Math.max(...pts.map((p) => p.r)) + 60;
          const Y = (v) => 4 + (1 - (v - lo) / (hi - lo)) * 52;
          const X = (v) => 2 + v * 0.96;
          const dLine = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(2)} ${Y(p.r).toFixed(2)}`).join('');
          const dArea = `${dLine}L${X(pts.at(-1).x).toFixed(2)} 60L${X(0)} 60Z`;
          const thresholds = [1200, 1400, 1600, 1900, 2100, 2300, 2400, 2600, 3000].filter((v) => v > lo && v < hi);
          let peakShown = false;
          const dots = pts
            .slice(1)
            .map((p, i) => {
              const pk = p.peak && !peakShown;
              if (pk) peakShown = true;
              return `<circle class="${pk ? 'peak' : ''}" cx="${X(p.x)}" cy="${Y(p.r)}" r="${pk ? 1.6 : 0.9}" style="--d:${0.6 + (i / pts.length) * 2.2}s"/>`;
            })
            .join('');
          const rankUp = r.startRank.title !== r.endRank.title && r.startRank.title !== 'unrated';
          return `
          ${decor([['spark', T.ink.ac, 78, 8, 14, 'spin', 0.3, { sp: 8 }], ['stripes', T.ink.ac2, -10, 84, 30, 'float', 0.5]])}
          <div class="content">
            <div class="eyebrow rv">Rating journey</div>
            <div class="h2">${m(`${r.start} → ${r.end}`, 0.15)}</div>
            <div class="big" style="color:${r.change >= 0 ? 'var(--ac)' : 'var(--ac2)'}">${m(signed(r.change), 0.3)}</div>
            <svg class="chart rv" style="--d:.3s" viewBox="0 0 100 60">
              ${thresholds.map((v) => `<line class="band-line" x1="0" x2="100" y1="${Y(v)}" y2="${Y(v)}"/><text class="band-label" x="99" y="${Y(v) - 0.8}" text-anchor="end">${v}</text>`).join('')}
              <path class="area" d="${dArea}"/>
              <path class="line" d="${dLine}"/>
              ${dots}
            </svg>
            <div class="p rv" style="--d:1.6s">Peaked at <b class="ac">${r.peak.rating}</b> on ${fmtDate(r.peak.date)}.${
              rankUp ? ` You went from <b>${esc(r.startRank.title)}</b> to <b>${esc(r.endRank.title)}</b>.` : ''
            }</div>
            ${r.allTimeHighThisYear ? `<div class="pill pop" style="--d:2.2s">★ New all-time high</div>` : ''}
          </div>`;
        },
        after: (el) => {
          const line = el.querySelector('path.line');
          if (line) {
            const len = Math.ceil(line.getTotalLength()) + 1;
            line.style.strokeDasharray = len;
            line.style.setProperty('--len', len);
          }
        },
      });
    }

    // 11. highs & lows
    if (D.rating) {
      const r = D.rating;
      S.push({
        theme: 'peach',
        html: () => `
          ${decor([['flower', T.peach.ac2, 72, 4, 26, 'spin', 0.2, { sp: 20 }], ['ring', T.peach.ac, -16, 74, 46, 'float', 0.4, { w: 5 }]])}
          <div class="content">
            <div class="eyebrow rv">Highs &amp; lows</div>
            <div class="h2">${m('Every rating', 0.15)}${m('tells a story.', 0.28)}</div>
            <div class="card rv" style="--d:.6s">
              <div class="k">Best contest</div>
              <div class="v">${signed(r.best.delta)}</div>
              <div class="t">${esc(r.best.name)} · place #${fmtN(r.best.rank)}</div>
            </div>
            ${
              r.worst
                ? `<div class="card alt rv" style="--d:1s">
                <div class="k">The one we don't talk about</div>
                <div class="v">${signed(r.worst.delta)}</div>
                <div class="t">${esc(r.worst.name)}</div>
              </div>`
                : `<div class="card alt rv" style="--d:1s"><div class="k">Rating drops</div><div class="v">0</div><div class="t">Not a single one. Absolute cinema.</div></div>`
            }
            <div class="small rv" style="--d:1.4s">Best place: <b>#${fmtN(r.bestRank.rank)}</b> in ${esc(r.bestRank.name)}. ${r.positiveCount} of ${r.contests.length} contests went up.</div>
          </div>`,
      });
    }

    // contest deep-dive: percentiles + performance for best/worst (fetched in the background), biggest upset
    if (D.rating || D.upset) {
      S.push({
        id: 'deepdive',
        theme: 'butter',
        html: () => {
          const r = D.rating, cp = D.contestPerf;
          const card = (c, perf, label, alt, d) => {
            if (!c) return '';
            let line = `place #${fmtN(c.rank)}`;
            if (perf) line = `place #${fmtN(c.rank)} of ${fmtN(perf.n)} · <b>top ${topPct(c.rank / perf.n)}</b>${perf.perf != null ? `<br>performed like a <b>${perf.perf}</b>` : ''}`;
            else if (cp === undefined) line += ' · <span class="dots">reading the standings</span>';
            return `<div class="card ${alt ? 'alt' : ''} rv" style="--d:${d}s"><div class="k">${label} · ${signed(c.delta)}</div>
              <div class="t" style="font-weight:800;font-size:4.6cqw">${esc(c.name)}</div><div class="t">${line}</div></div>`;
          };
          return `
          ${decor([['star', T.butter.ac, 70, 4, 30, 'spin', 0.2, { n: 5, inner: 0.45, sp: 16 }], ['ring', T.butter.ac2, -14, 84, 36, 'float', 0.4, { w: 6 }]])}
          <div class="content">
            <div class="eyebrow rv">Contest deep-dive</div>
            <div class="h2">${m('Where you really', 0.15)}${m('finished.', 0.28)}</div>
            ${r ? card(r.best, cp && cp.best, 'Best contest', false, 0.5) : ''}
            ${r && r.worst ? card(r.worst, cp && cp.worst, 'Toughest contest', true, 0.8) : ''}
            ${
              D.upset
                ? `<div class="card alt rv" style="--d:1.1s"><div class="k">Biggest upset · +${D.upset.gap}</div>
                  <div class="t">Rated <b>${D.upset.myRating}</b>, you solved a <b>${D.upset.rating}</b> live: ${probLink(D.upset)}</div></div>`
                : ''
            }
          </div>`;
        },
      });
    }

    // 12. speed
    if (D.speed.fastestInContest) {
      const f = D.speed.fastestInContest;
      const l = D.speed.latestInContest;
      S.push({
        theme: 'violet',
        html: () => `
          ${decor([['spark', T.violet.ac, 70, 16, 22, 'spin', 0.3, { sp: 4 }], ['spark', T.violet.ac2, 8, 70, 12, 'spin rev', 0.5, { sp: 3 }]])}
          ${band(['FAST', '→', 'FASTER', '→', 'ACCEPTED', '→'], { bottom: 10, bg: T.violet.ac, fg: T.violet.bg, rot: -6 })}
          <div class="content">
            <div class="eyebrow rv">Speedrun</div>
            <div class="h2">${m('Fastest accept', 0.15)}${m('in a contest:', 0.28)}</div>
            <div class="big xl zoom" style="--d:.5s">${fmtDur(f.seconds)}</div>
            <div class="p rv" style="--d:1.1s">From the starting gun to <b>Accepted</b> on ${probLink(f)}.</div>
            <div class="small rv" style="--d:1.3s">${esc(f.contestName)}</div>
            ${l && l.seconds > f.seconds ? `<div class="small rv" style="--d:1.6s">Your latest accept came <b>${fmtDur(l.seconds)}</b> into a contest. Never give up.</div>` : ''}
          </div>`,
      });
    }

    // 13. pain
    if (D.painful || D.nemesis) {
      const pa = D.painful, ne = D.nemesis;
      const vcls = (v) => (v === 'OK' ? 'ok' : v === 'TIME_LIMIT_EXCEEDED' ? 'tle' : v === 'RUNTIME_ERROR' ? 're' : v === 'COMPILATION_ERROR' ? 'ce' : '');
      const vshort = (v) => ({ OK: 'AC', WRONG_ANSWER: 'WA', TIME_LIMIT_EXCEEDED: 'TLE', MEMORY_LIMIT_EXCEEDED: 'MLE', RUNTIME_ERROR: 'RE', COMPILATION_ERROR: 'CE', IDLENESS_LIMIT_EXCEEDED: 'ILE', CHALLENGED: 'HACKED' })[v] || v.slice(0, 3);
      const seq = (list, d0) => list.slice(-14).map((v, i) => `<span class="vchip ${vcls(v)}" style="--d:${d0 + i * 0.16}s">${vshort(v)}</span>`).join('');
      S.push({
        theme: 'tomato',
        html: () => `
          ${decor([['star', T.tomato.ac2, 70, 6, 30, 'spin', 0.2, { n: 7, inner: 0.4, sp: 14 }]])}
          <div class="content">
            <div class="eyebrow rv">The one that hurt</div>
            ${
              pa
                ? `<div class="h2">${m(`${plural(pa.tries, 'try', 'tries')}.`, 0.15)}</div>
            <div class="p rv" style="--d:.4s">That's what ${probLink(pa)}${pa.rating ? ` (${pa.rating})` : ''} took. ${pa.spanSeconds > 3600 ? `${Math.round(pa.spanSeconds / 3600)} hours from first submit to green.` : `${fmtDur(pa.spanSeconds)} from first submit to green.`}</div>
            <div class="verdict-seq">${seq(pa.verdicts, 0.7)}</div>`
                : ''
            }
            ${
              ne
                ? `<div class="card alt rv" style="--d:${pa ? 1.6 + Math.min(pa.verdicts.length, 14) * 0.16 : 0.4}s;margin-top:1.4cqh">
                <div class="k">Still haunting you</div>
                <div class="t" style="font-weight:800;font-size:5cqw">${probLink(ne)}${ne.rating ? ` · ${ne.rating}` : ''}</div>
                <div class="t">${plural(ne.wrongAttempts, 'attempt')} and no green. Unfinished business for next year.</div>
              </div>`
                : ''
            }
          </div>`,
      });
    }

    // 14. languages
    if (D.languages.families.length) {
      const fams = D.languages.families.slice(0, 4);
      const top = fams[0];
      S.push({
        theme: 'cobalt',
        html: () => `
          ${decor([['squiggle', T.cobalt.ac2, 52, 8, 50, 'float', 0.3], ['dot', T.cobalt.ac, 76, 72, 30, 'blob', 0.5]])}
          <div class="content">
            <div class="eyebrow rv">Mother tongue</div>
            <div class="h2">${m('You speak', 0.15)}</div>
            <div class="big zoom" style="--d:.45s;font-size:${top.name.length > 6 ? 20 : 30}cqw">${esc(top.name)}</div>
            <div class="p rv" style="--d:1s">${pct(top.share)} of everything you submitted.</div>
            <div class="vbars">
              ${fams
                .map(
                  (f, i) => `<div class="vrow rv" style="--d:${1.2 + i * 0.12}s"><span>${esc(f.name)}</span>
                  <span class="track"><span class="fill ${i === 0 ? 'ac' : ''}" style="--w:${f.share * 100}%;--d:${1.3 + i * 0.12}s"></span></span>
                  <span class="n">${fmtN(f.count)}</span></div>`
                )
                .join('')}
            </div>
            <div class="small rv" style="--d:1.8s">Go-to compiler: <span class="mono">${esc(D.languages.topExact)}</span></div>
          </div>`,
      });
    }

    // 15. bloopers
    const vmap = Object.fromEntries(D.verdicts.map((v) => [v.verdict, v.count]));
    const bloopers = [
      ['TIME_LIMIT_EXCEEDED', 'times too slow'],
      ['WRONG_ANSWER', 'wrong answers'],
      ['RUNTIME_ERROR', 'runtime errors'],
      ['MEMORY_LIMIT_EXCEEDED', 'times out of memory'],
      ['COMPILATION_ERROR', "didn't even compile"],
      ['CHALLENGED', 'times hacked'],
    ].filter(([k]) => vmap[k]);
    if (bloopers.length) {
      S.push({
        theme: 'sky',
        html: () => `
          ${decor([['star', T.sky.ac, 68, 4, 34, 'spin wiggle', 0.2, { n: 9, inner: 0.55, sp: 30 }], ['half', T.sky.ac2, -20, 88, 70, 'float', 0.4]])}
          <div class="content">
            <div class="eyebrow rv">Blooper reel</div>
            <div class="h2">${m('Not every submit', 0.15)}${m('was a banger.', 0.28)}</div>
            <div class="stats" style="margin-top:2cqh">
              ${bloopers
                .slice(0, 4)
                .map(([k, l], i) => `<div class="stat ${i === 0 ? 'ac' : ''} pop" style="--d:${0.6 + i * 0.15}s"><b>${count(vmap[k])}</b><span>${l}</span></div>`)
                .join('')}
            </div>
            <div class="p rv" style="--d:1.4s">${
              vmap.TIME_LIMIT_EXCEEDED ? 'The servers have asked you to please use fast I/O.' : vmap.COMPILATION_ERROR ? 'A missing semicolon has entered the chat.' : 'Wrong answer on test 2 builds character.'
            }</div>
            ${D.speed.avgRuntimeMs != null ? `<div class="small rv" style="--d:1.6s">On the bright side: your accepted code ran in ${fmtN(D.speed.avgRuntimeMs)} ms on average, and peaked at ${fmtN(D.speed.peakMemoryMb)} MB of memory.</div>` : ''}
          </div>`,
      });
    }

    // highlights reel
    {
      const order = ['firstAc', 'milestone', 'rankUp', 'bestDay', 'nightOwl', 'fullClear', 'revenge', 'wa1'];
      const ranks = D.highlights.filter((h) => h.type === 'rankUp');
      const hl = D.highlights.filter((h) => h.type !== 'rankUp');
      if (ranks.length) hl.push(ranks[ranks.length - 1]);
      hl.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
      const themes = ['pink', 'plum', 'sky', 'peach', 'cobalt', 'cream', 'tomato', 'butter'];
      const decs = [
        (th) => [['spark', th.ac, 74, 12, 18, 'spin', 0.3, { sp: 6 }], ['half', th.ac2, -6, 86, 60, 'float', 0.4]],
        (th) => [['flower', th.ac2, 64, 2, 36, 'spin', 0.2, { sp: 20 }], ['dot', th.ac, 6, 80, 16, 'float', 0.5]],
        (th) => [['star', th.ac, 66, 64, 40, 'spin', 0.3, { n: 10, inner: 0.6, sp: 18 }], ['squiggle', th.ac2, 4, 10, 36, 'float', 0.5]],
        (th) => [['ring', th.ac, 60, 6, 40, 'float', 0.2, { w: 8 }], ['spark', th.ac2, 10, 76, 14, 'spin rev', 0.5, { sp: 5 }]],
      ];
      const vl = { OK: 'Accepted', WRONG_ANSWER: 'Wrong answer', TIME_LIMIT_EXCEEDED: 'Time limit exceeded', RUNTIME_ERROR: 'Runtime error', COMPILATION_ERROR: 'Compilation error' };
      const view = (h) => {
        switch (h.type) {
          case 'firstAc': return { eb: 'Day one', top: `Your first green of ${y}`, big: fmtDate(h.date), bottom: `${probLink(h.problem)}. And so it began.` };
          case 'milestone': return { eb: 'Milestone', top: 'Submission number', big: fmtN(h.n), bottom: `of your career landed on ${fmtDate(h.date)}: ${probLink(h.problem)}. Verdict: <b>${esc(vl[h.verdict] || h.verdict)}</b>.` };
          case 'rankUp': return { eb: 'Level up', top: 'You became', bigHtml: `<span class="pill pop" style="--d:.5s;--rc:${esc(h.color)};font-size:7.5cqw;padding:2cqh 5cqw"><span class="dot"></span>${esc(h.rank)}</span>`, bottom: `on ${fmtDate(h.date)}, after ${esc(h.contest)}. First time ever.` };
          case 'bestDay': return { eb: 'Best day', top: `On ${fmtDate(h.date)} you solved`, big: String(h.solved), bottom: 'problems in a single day. Absolute machine.' };
          case 'nightOwl': return { eb: 'After hours', top: 'Accepted at', big: h.time, bottom: `on ${fmtDate(h.date)}: ${probLink(h.problem)}. Please go to sleep.` };
          case 'fullClear': return { eb: 'Full clear', top: 'You solved every problem', big: h.count > 1 ? `${h.count}×` : '100%', bottom: h.count > 1 ? `in ${h.count} live contests, like all ${h.example.problems} of ${esc(h.example.name)}.` : `of ${esc(h.example.name)}, live. All ${h.example.problems} of them.` };
          case 'revenge': return { eb: 'Revenge arc', top: 'Failed it in contest, solved it later:', big: String(h.count), bottom: `${h.count === 1 ? 'problem' : 'problems'}. Sweetest one: ${probLink(h.example)}${h.example.rating ? ` (${h.example.rating})` : ''}.` };
          case 'wa1': return { eb: 'Blooper', top: 'Wrong answer on test 1', big: `${h.count}×`, bottom: 'Did you even run the samples?' };
        }
        return null;
      };
      hl.slice(0, 7).forEach((h, i, arr) => {
        const v = view(h);
        if (!v) return;
        const thName = themes[i % themes.length], th = T[thName];
        const size = v.big ? Math.min(34, 150 / v.big.length) : 0;
        S.push({
          theme: thName,
          duration: 6000,
          html: () => `
            ${decor(decs[i % decs.length](th))}
            <div class="content">
              <div class="eyebrow rv">Highlight ${i + 1}/${arr.length} · ${v.eb}</div>
              <div class="h2">${m(v.top, 0.15)}</div>
              ${v.bigHtml || `<div class="big zoom" style="--d:.45s;font-size:${size}cqw">${esc(v.big)}</div>`}
              <div class="p rv" style="--d:.9s">${v.bottom}</div>
            </div>`,
        });
      });
    }

    // 16. blog
    if (D.blogs.count > 0) {
      const b = D.blogs;
      S.push({
        theme: 'butter',
        html: () => `
          ${decor([['flower', T.butter.ac2, 66, 60, 44, 'spin', 0.3, { sp: 24 }]])}
          <div class="content">
            <div class="eyebrow rv">Writer's corner</div>
            <div class="h2">${m(`You wrote ${plural(b.count, 'blog post')}.`, 0.15)}</div>
            <div class="p rv" style="--d:.6s">Collecting <b>${signed(b.totalVotes)}</b> votes from the community.</div>
            ${b.top ? `<div class="card rv" style="--d:1s"><div class="k">Most loved post · ${signed(b.top.rating)}</div><div class="t" style="font-weight:800;font-size:5cqw"><a class="link" href="${esc(b.top.url)}" target="_blank" rel="noopener">${esc(b.top.title || 'Untitled')}</a></div></div>` : ''}
          </div>`,
      });
    }

    // leaderboard / peers / top 200 / twin (precomputed benchmark)
    const C = D.compare;
    if (C && C.world) {
      const w = C.world;
      S.push({
        theme: 'cream',
        html: () => `
          ${decor([['star', T.cream.ac, 62, 2, 44, 'spin', 0.2, { n: 16, inner: 0.82, sp: 26 }], ['dot', T.cream.ac2, -8, 84, 22, 'float', 0.4]])}
          <div class="content">
            <div class="eyebrow rv">Leaderboard</div>
            <div class="h2">${m('Right now you are', 0.15)}</div>
            <div class="big xl zoom" style="--d:.4s;font-size:${Math.min(38, 160 / (String(w.rank).length + 1))}cqw">#${fmtN(w.rank)}</div>
            <div class="p rv" style="--d:.9s">in the world among ${fmtN(w.of)} active rated coders. That's the <b class="ac">top ${topPct(w.rank / w.of)}</b>.</div>
            <div class="stats">
              ${C.country ? `<div class="stat ac rv" style="--d:1.2s"><b>#${fmtN(C.country.rank)}</b><span>in ${esc(C.country.name)}<br>of ${fmtN(C.country.of)}</span></div>` : ''}
              ${C.org ? `<div class="stat rv" style="--d:1.35s"><b>#${fmtN(C.org.rank)}</b><span>at ${esc(C.org.name)}<br>of ${fmtN(C.org.of)}</span></div>` : ''}
            </div>
            <div class="small rv" style="--d:1.6s">Active = rated in the last months. Snapshot from ${fmtDate(C.snapshot)}.</div>
          </div>`,
      });
    }
    const pctSlide = (g, theme, eyebrow, title, note, decorItems) => {
      if (!g || !g.rows.length) return;
      S.push({
        theme,
        duration: 9000,
        html: () => `
          ${decor(decorItems)}
          <div class="content">
            <div class="eyebrow rv">${eyebrow}</div>
            <div class="h2">${title}</div>
            <div class="prows">
              ${g.rows
                .map(
                  (r, i) => `<div class="prow rv" style="--d:${0.5 + i * 0.15}s">
                    <div class="pr1"><span>${r.label}</span><b>${r.you}</b></div>
                    <div class="ptrack"><span class="pfill" style="--w:${Math.max(2, r.better * 100)}%;--d:${0.7 + i * 0.15}s"></span><span class="pmed" title="median"></span></div>
                    <div class="pr2">better than <b>${Math.round(r.better * 100)}%</b> · typical: ${r.median}</div>
                  </div>`
                )
                .join('')}
            </div>
            <div class="small rv" style="--d:${0.8 + g.rows.length * 0.15}s">${note}</div>
          </div>`,
      });
    };
    if (C && C.peers)
      pctSlide(C.peers, 'sky', `You vs other ${esc(C.peers.rank)}s`, `${m('How you stack up', 0.15)}${m(`against ${fmtN(C.peers.n)} peers.`, 0.28)}`,
        `Compared with a sample of ${esc(C.peers.rank)}s active in ${y}. The middle tick is the typical one.`,
        [['spark', T.sky.ac, 80, 6, 12, 'spin', 0.3, { sp: 6 }]]);
    if (C && C.top)
      pctSlide(C.top, 'ink', C.top.isMember ? "You're in the top 200" : 'You vs the top 200', `${m('Measured against', 0.15)}${m('the very best.', 0.28)}`,
        'The 200 highest-rated active coders, same year.',
        [['star', T.ink.ac2, 76, 4, 24, 'spin', 0.3, { n: 8, inner: 0.5, sp: 14 }]]);
    if (C && C.twin) {
      const tw = C.twin;
      S.push({
        theme: 'violet',
        html: () => `
          ${decor([['flower', T.violet.ac2, -20, 66, 60, 'spin', 0.2, { sp: 30 }], ['spark', T.violet.ac, 80, 10, 14, 'spin', 0.5, { sp: 6 }]])}
          <div class="content" style="align-items:center;text-align:center">
            <div class="eyebrow rv">Your top-coder twin</div>
            <div class="h2">${m('Your problem taste is', 0.15)}</div>
            <div class="big zoom" style="--d:.45s">${count(Math.round(tw.sim * 100), '%')}</div>
            <div class="h3">${m('similar to', 0.7)}</div>
            <div class="avatar-wrap pop" style="--d:1s;width:34cqw;height:34cqw;margin:1cqh auto 0;--rc:${esc(tw.color)}">
              ${tw.avatar ? `<img class="avatar" src="${esc(tw.avatar)}" alt="" />` : ''}
            </div>
            <div class="pill rv" style="--d:1.2s;--rc:${esc(tw.color)};font-size:5cqw"><span class="dot"></span>${esc(tw.handle)} · ${tw.rating}</div>
            ${tw.shared.length ? `<div class="p rv" style="--d:1.5s">You both live on ${tw.shared.map((x) => `<b>${esc(x)}</b>`).join(', ')}.</div>` : ''}
          </div>`,
      });
    }

    // 17. vs last year
    if (D.comparison) {
      const { current: c, previous: pv } = D.comparison;
      const rows = [
        ['Problems solved', pv.solved, c.solved],
        ['Submissions', pv.submissions, c.submissions],
        ['Active days', pv.activeDays, c.activeDays],
        ['Rated contests', pv.ratedContests, c.ratedContests],
      ];
      if (pv.endRating != null && c.endRating != null) rows.push(['Year-end rating', pv.endRating, c.endRating]);
      S.push({
        theme: 'plum',
        html: () => `
          ${decor([['ring', T.plum.ac, 66, 4, 36, 'float', 0.3, { w: 6 }], ['spark', T.plum.ac2, 10, 86, 12, 'spin', 0.5, { sp: 6 }]])}
          <div class="content">
            <div class="eyebrow rv">${y - 1} vs ${y}</div>
            <div class="h2">${m('You vs.', 0.15)}${m('last year you.', 0.28)}</div>
            <div class="cmp" style="margin-top:2cqh">
              ${rows
                .map(([l, a, b], i) => {
                  const dir = b > a ? 'up' : b < a ? 'down' : '';
                  return `<div class="cmprow from-right" style="--d:${0.5 + i * 0.15}s"><span class="lbl">${l}</span>
                  <span class="vals"><span class="old">${fmtN(a)}</span><span class="new">${fmtN(b)}</span><span class="arr ${dir}">${dir === 'up' ? '▲' : dir === 'down' ? '▼' : '='}</span></span></div>`;
                })
                .join('')}
            </div>
            <div class="p rv" style="--d:1.5s">${c.solved >= pv.solved ? 'Character development, confirmed.' : 'Some years you sprint, some years you rest. Both count.'}</div>
          </div>`,
      });
    }

    // 18. persona
    const a = D.archetype;
    S.push({
      theme: 'ink',
      duration: 10000,
      cls: 'center',
      html: () => {
        const words = a.title.split(' ');
        return `
        <div class="decor"><div class="conic"></div></div>
        ${decor([['spark', T.ink.fg, 76, 12, 14, 'spin', 1.2, { sp: 6 }], ['spark', T.ink.ac, 12, 78, 10, 'spin rev', 1.4, { sp: 5 }]])}
        <div class="content">
          <div class="eyebrow rv">Your coding persona is…</div>
          <div class="persona-title">${words.map((w, i) => `<span class="w" style="--d:${0.9 + i * 0.28}s">${esc(w)}</span>`).join(' ')}</div>
          <div class="p rv" style="--d:${1.4 + words.length * 0.28}s">${esc(a.blurb)}</div>
          <div class="chips rv" style="--d:${1.7 + words.length * 0.28}s">${a.traits.map((x) => `<span class="chip fill">${esc(x)}</span>`).join('')}</div>
        </div>`;
      },
    });

    // 19. summary
    S.push({
      id: 'summary',
      theme: 'violet',
      duration: Infinity,
      html: () => {
        const cells = [
          ['Solved', fmtN(t.solved)],
          ['Submissions', fmtN(t.submissions)],
          ['Active days', fmtN(D.calendar.activeDays)],
          ['Rating', D.rating ? `${signed(D.rating.change)}` : '—'],
          ['Top tag', D.tags.top[0]?.tag || '—'],
          ['Language', D.languages.families[0]?.name || '—'],
          ['Hardest', D.difficulty.hardest ? String(D.difficulty.hardest.rating) : '—'],
          ['Streak', plural(D.calendar.longestStreak.length || 0, 'day')],
        ];
        return `
        ${decor([['star', T.violet.ac2, 68, -6, 44, 'spin', 0.1, { n: 12, inner: 0.7, sp: 40 }]])}
        <div class="content summary" data-summary>
          <div class="eyebrow rv">Codeforces Wrapped ${y}</div>
          <div class="sum-head rv" style="--d:.15s;--rc:${esc(p.rankColor)}">
            ${p.avatar ? `<img src="${esc(p.avatar)}" alt="" />` : ''}
            <div><div class="hn">${esc(p.handle)}</div><div class="ar">${esc(a.title)}</div></div>
          </div>
          <div class="sum-grid">
            ${cells.map(([k, v], i) => `<div class="sum-cell pop" style="--d:${0.3 + i * 0.07}s"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}
          </div>
          <div class="actions rv" style="--d:1s">
            <button class="btn" data-act="share">Save image</button>
            <button class="btn" data-act="rival">⚔ Battle a rival</button>
            <button class="btn ghost" data-act="replay">↺ Replay</button>
            <button class="btn ghost" data-act="copy">Copy link</button>
            <button class="btn ghost" data-act="restart">New handle</button>
          </div>
          <form class="rival-form" hidden>
            <input name="rival" placeholder="rival's handle" autocomplete="off" spellcheck="false" autocapitalize="off" />
            <button class="btn" type="submit">Fight</button>
          </form>
          <div class="small rival-msg"></div>
        </div>`;
      },
    });

    return S;
  }

  // ------------------------------------------------------------------ player
  let BENCH = null;
  const frame = $('#frame'), slideEl = $('#slide'), barsEl = $('#bars');
  const P = { slides: [], i: 0, elapsed: 0, paused: false, userPaused: false, last: 0, raf: 0, data: null };
  const DEFAULT_MS = 8000;

  function applyTheme(name) {
    const th = T[name];
    for (const [k, v] of Object.entries(th)) frame.style.setProperty('--' + k, v);
    const bd = document.getElementById('backdrop');
    bd.style.setProperty('--bd', th.bg + '66');
    bd.style.setProperty('--b1', th.bg);
    bd.style.setProperty('--b2', th.ac);
    bd.style.setProperty('--b3', th.ac2);
  }

  function animateCounts(root) {
    root.querySelectorAll('[data-count]').forEach((el) => {
      const target = +el.dataset.count, fmt = el.dataset.fmt || '';
      const host = el.closest('[style*="--d"]');
      const delay = host ? parseFloat(getComputedStyle(host).getPropertyValue('--d')) * 1000 || 0 : 0;
      const dur = 1400;
      const t0 = performance.now() + delay;
      const step = (now) => {
        if (!el.isConnected) return;
        const k = Math.min(1, Math.max(0, (now - t0) / dur));
        const e = 1 - Math.pow(2, -10 * k);
        el.textContent = fmtN(Math.round(target * (k === 1 ? 1 : e))) + fmt;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function show(i) {
    P.i = Math.max(0, Math.min(P.slides.length - 1, i));
    P.elapsed = 0;
    const s = P.slides[P.i];
    applyTheme(s.theme);
    slideEl.className = 'slide ' + (s.cls || '');
    slideEl.innerHTML = s.html();
    if (s.after) s.after(slideEl);
    fitContent();
    [...barsEl.children].forEach((b, j) => (b.firstChild.style.width = j < P.i ? '100%' : '0%'));
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        slideEl.classList.add('active');
        animateCounts(slideEl);
      })
    );
  }

  // if a slide's content is taller than the frame, scale it down instead of letting it overflow
  function fitContent() {
    const c = slideEl.querySelector('.content');
    if (!c) return;
    c.style.transform = '';
    const cs = getComputedStyle(slideEl);
    const avail = slideEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const need = c.offsetHeight; // layout height; ignores the reveal transforms
    if (need > avail + 1) {
      const k = Math.max(0.6, avail / need);
      c.style.transformOrigin = slideEl.classList.contains('center') ? 'center center' : 'top center';
      c.style.transform = `scale(${k})`;
    }
  }
  window.addEventListener('resize', () => { if ($('#story').classList.contains('show')) fitContent(); });
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { if ($('#story').classList.contains('show')) fitContent(); });

  const go = (d) => {
    const n = P.i + d;
    if (n < 0 || n >= P.slides.length) {
      if (n < 0) show(0);
      return;
    }
    show(n);
  };

  function tick(now) {
    const dt = Math.min(100, now - (P.last || now));
    P.last = now;
    const s = P.slides[P.i];
    if (s) {
      const dur = s.duration ?? DEFAULT_MS;
      if (!P.paused && !P.userPaused && isFinite(dur)) P.elapsed += dt;
      const frac = isFinite(dur) ? Math.min(1, P.elapsed / dur) : 1;
      const bar = barsEl.children[P.i];
      if (bar) bar.firstChild.style.width = frac * 100 + '%';
      if (isFinite(dur) && P.elapsed >= dur) go(1);
    }
    P.raf = requestAnimationFrame(tick);
  }

  function renderBars() {
    barsEl.innerHTML = P.slides.map(() => '<span><i></i></span>').join('');
    [...barsEl.children].forEach((b, j) => (b.firstChild.style.width = j < P.i ? '100%' : '0%'));
  }

  function startStory(data) {
    P.i = 0;
    P.data = data;
    P.slides = buildSlides(data);
    renderBars();
    $('#brand-year').textContent = data.year;
    screen('story');
    P.userPaused = false;
    $('#pause').textContent = '❚❚';
    show(0);
    cancelAnimationFrame(P.raf);
    P.last = 0;
    P.raf = requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------ benchmark comparisons
  const topPct = (x) => (x < 0.001 ? '0.1%' : x < 0.1 ? (Math.ceil(x * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%' : Math.ceil(x * 100) + '%');
  const rankIn = (descArr, r) => {
    let lo = 0, hi = descArr.length; // count of values > r
    while (lo < hi) { const mid = (lo + hi) >> 1; if (descArr[mid] > r) lo = mid + 1; else hi = mid; }
    return lo + 1;
  };
  const METRIC_DEFS = [
    ['solved', 'Problems solved', (v) => fmtN(v), true],
    ['acceptanceRate', 'Acceptance rate', pct, true],
    ['activeDays', 'Active days', (v) => fmtN(v), true],
    ['avgDifficulty', 'Avg. problem rating', (v) => fmtN(v), true],
    ['ratingChange', 'Rating change', signed, true],
    ['oneShotRate', 'Solved on first try', pct, true],
    ['fastestSeconds', 'Fastest contest accept', fmtDur, false],
    ['longestStreak', 'Longest streak', (v) => plural(v, 'day'), true],
  ];
  function groupRows(D, g, max = 5) {
    if (!g || g.n < 8) return null;
    const rows = [];
    for (const [k, label, fmt, higher] of METRIC_DEFS) {
      const v = D.metrics[k], arr = g[k];
      if (v == null || !arr || arr.length < 8) continue;
      let below = 0, eq = 0;
      for (const a of arr) { if (a < v) below++; else if (a === v) eq++; }
      const p = (below + eq / 2) / arr.length;
      rows.push({ label, you: fmt(v), median: fmt(arr[Math.floor(arr.length / 2)]), better: higher ? p : 1 - p });
      if (rows.length >= max) break;
    }
    return rows.length ? { rows, n: g.n } : null;
  }
  let worldCache = null;
  function computeCompare(D, B) {
    if (!B || B.year !== D.year) return null;
    const out = { snapshot: B.snapshotAt.slice(0, 10) };
    const r = D.profile.rating;
    if (r != null) {
      if (!worldCache || worldCache.b !== B) worldCache = { b: B, arr: Object.values(B.countries).flat().sort((a, b) => b - a) };
      out.world = { rank: rankIn(worldCache.arr, r), of: worldCache.arr.length };
      const c = D.profile.country && B.countries[D.profile.country];
      if (c) out.country = { name: D.profile.country, rank: rankIn(c, r), of: c.length };
      const o = D.profile.organization && B.orgs[D.profile.organization];
      if (o) out.org = { name: D.profile.organization, rank: rankIn(o, r), of: o.length };
      const rankTitle = window.CFStats.rankOf(r).title;
      const pr = groupRows(D, B.groups[rankTitle]);
      if (pr) out.peers = { ...pr, rank: rankTitle };
    }
    if (D.totals.submissions > 0) {
      const tr = groupRows(D, B.groups.top);
      if (tr) out.top = { ...tr, isMember: B.top.some((u) => u.handle.toLowerCase() === D.profile.handle.toLowerCase()) };
    }
    // twin: cosine similarity of tag mix
    const mine = D.tags.all || {};
    const total = Object.values(mine).reduce((a, b) => a + b, 0);
    if (D.totals.solved >= 10 && total) {
      const a = Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, v / total]));
      // pick the twin by what makes your mix *different* from the average top coder (centered cosine),
      // then show the plain similarity of the two mixes
      const mean = {};
      for (const u of B.top) for (const [k, v] of Object.entries(u.taste)) mean[k] = (mean[k] || 0) + v / B.top.length;
      const keys = [...new Set([...Object.keys(mean), ...Object.keys(a)])];
      const cos = (x, y, center) => {
        let dot = 0, nx = 0, ny = 0;
        for (const k of keys) {
          const xv = (x[k] || 0) - (center ? mean[k] || 0 : 0), yv = (y[k] || 0) - (center ? mean[k] || 0 : 0);
          dot += xv * yv; nx += xv * xv; ny += yv * yv;
        }
        return nx && ny ? dot / Math.sqrt(nx * ny) : 0;
      };
      let best = null;
      for (const u of B.top) {
        if (u.handle.toLowerCase() === D.profile.handle.toLowerCase()) continue;
        const score = cos(a, u.taste, true);
        if (!best || score > best.score) best = { ...u, score, sim: cos(a, u.taste, false) };
      }
      if (best) {
        const shared = Object.keys(best.taste)
          .filter((k) => a[k])
          .sort((x, y) => Math.min(a[y], best.taste[y]) - Math.min(a[x], best.taste[x]))
          .slice(0, 3);
        out.twin = { handle: best.handle, rating: best.rating, avatar: best.avatar, sim: best.sim, shared, color: window.CFStats.rankOf(best.rating).color };
      }
    }
    return out;
  }

  // performance rating: the rating R at which your expected place equals your actual place
  function performanceIn(list, handle) {
    const me = list.find((x) => x.handle.toLowerCase() === handle.toLowerCase());
    if (!me) return null;
    const rs = list.filter((x) => x !== me).map((x) => x.oldRating || 1400);
    const seed = (R) => { let s = 1; for (const r of rs) s += 1 / (1 + Math.pow(10, (R - r) / 400)); return s; };
    let lo = -1000, hi = 6000;
    for (let i = 0; i < 36; i++) { const mid = (lo + hi) / 2; if (seed(mid) > me.rank) lo = mid; else hi = mid; }
    return Math.round((lo + hi) / 2);
  }
  async function loadContestPerf(D) {
    const r = D.rating;
    if (!r) { D.contestPerf = null; return; }
    const targets = { best: r.best };
    if (r.worst && r.worst.contestId !== r.best.contestId) targets.worst = r.worst;
    const out = {};
    for (const [k, c] of Object.entries(targets)) {
      try {
        const list = await window.CFApi.call('contest.ratingChanges', { contestId: c.contestId });
        out[k] = { n: list.length, perf: performanceIn(list, D.profile.handle) };
      } catch {
        out[k] = null;
      }
    }
    D.contestPerf = out;
    if (P.data === D && P.slides[P.i] && P.slides[P.i].id === 'deepdive') show(P.i);
  }

  // ------------------------------------------------------------------ rival mode
  function rivalSlide(A, R) {
    const rows = [
      ['Problems solved', A.totals.solved, R.totals.solved, true, fmtN],
      ['Submissions', A.totals.submissions, R.totals.submissions, true, fmtN],
      ['Acceptance', A.totals.submissions ? A.totals.acceptanceRate : null, R.totals.submissions ? R.totals.acceptanceRate : null, true, pct],
      ['Active days', A.calendar.activeDays, R.calendar.activeDays, true, fmtN],
      ['Hardest solve', A.difficulty.hardest?.rating ?? null, R.difficulty.hardest?.rating ?? null, true, String],
      ['Rating change', A.rating?.change ?? null, R.rating?.change ?? null, true, signed],
      ['Current rating', A.profile.rating, R.profile.rating, true, String],
      ['Fastest accept', A.speed.fastestInContest?.seconds ?? null, R.speed.fastestInContest?.seconds ?? null, false, fmtDur],
    ].filter(([, a, b]) => a != null || b != null);
    let you = 0, them = 0;
    const cmp = rows.map(([label, a, b, higher, fmt]) => {
      let w = 0;
      if (a != null && b != null && a !== b) w = (a > b) === higher ? 1 : -1;
      else if (a != null && b == null) w = 1;
      else if (b != null && a == null) w = -1;
      if (w > 0) you++;
      if (w < 0) them++;
      return { label, a: a == null ? '—' : fmt(a), b: b == null ? '—' : fmt(b), w };
    });
    const mineC = new Map((A.rating?.contests || []).map((c) => [c.contestId, c.rank]));
    let shared = 0, ahead = 0;
    for (const c of R.rating?.contests || []) if (mineC.has(c.contestId)) { shared++; if (mineC.get(c.contestId) < c.rank) ahead++; }
    const pa = A.profile, pr = R.profile;
    const verdict = you > them ? 'You take it.' : you < them ? `${esc(pr.handle)} takes it.` : "It's a draw.";
    return {
      id: 'rival',
      theme: 'tomato',
      duration: Infinity,
      html: () => `
        ${decor([['star', T.tomato.fg, 80, 88, 22, 'spin', 0.3, { n: 10, inner: 0.6, sp: 8 }]])}
        <div class="content vs">
          <div class="eyebrow rv">Head to head · ${A.year}</div>
          <div class="vs-head">
            <div class="vs-side pop" style="--d:.15s;--rc:${esc(pa.rankColor)}">${pa.avatar ? `<img src="${esc(pa.avatar)}" alt="">` : ''}<b>${esc(pa.handle)}</b></div>
            <div class="vs-mid zoom" style="--d:.4s">VS</div>
            <div class="vs-side pop" style="--d:.3s;--rc:${esc(pr.rankColor)}">${pr.avatar ? `<img src="${esc(pr.avatar)}" alt="">` : ''}<b>${esc(pr.handle)}</b></div>
          </div>
          <div class="vs-score zoom" style="--d:.7s">${you} – ${them}</div>
          <div class="vs-rows">
            ${cmp
              .map(
                (c, i) => `<div class="vs-row from-right" style="--d:${0.8 + i * 0.1}s">
                  <span class="${c.w > 0 ? 'win' : ''}">${c.a}</span><em>${c.label}</em><span class="${c.w < 0 ? 'win' : ''}">${c.b}</span></div>`
              )
              .join('')}
          </div>
          <div class="p rv" style="--d:${1 + cmp.length * 0.1}s"><b>${verdict}</b> ${shared ? `In ${plural(shared, 'shared contest')}, you finished ahead ${plural(ahead, 'time')}.` : 'No shared rated contests this year.'}</div>
          <div class="actions rv" style="--d:${1.2 + cmp.length * 0.1}s">
            <button class="btn" data-act="tosummary">← Summary</button>
            <button class="btn ghost" data-act="rival">New rival</button>
          </div>
        </div>`,
    };
  }
  async function loadRival(handle, statusEl) {
    const D = P.data;
    const mm = handle.match(/codeforces\.com\/profile\/([^/?#]+)/i);
    if (mm) handle = decodeURIComponent(mm[1]);
    if (!/^[A-Za-z0-9_.\-]{2,24}$/.test(handle)) throw new Error('That does not look like a handle.');
    if (handle.toLowerCase() === D.profile.handle.toLowerCase()) throw new Error("You can't battle yourself. Well, you can, but it's a draw.");
    if (statusEl) statusEl.textContent = 'Scouting your rival…';
    let raw;
    try {
      raw = await window.CFApi.fetchUser(handle, null, { skipBlogs: true });
    } catch (e) {
      throw new Error(e.notFound ? `No Codeforces user called "${handle}".` : e.message);
    }
    const R = window.CFStats.compute(raw, D.year, D.timezone, { problemCounts: BENCH?.problemCounts });
    P.slides = P.slides.filter((s) => s.id !== 'rival');
    P.slides.push(rivalSlide(D, R));
    renderBars();
    const q = new URLSearchParams(location.search);
    q.set('rival', R.profile.handle);
    history.replaceState(null, '', `${location.pathname}?${q}`);
    return P.slides.length - 1;
  }

  // ------------------------------------------------------------------ share image
  async function shareImage(D, btn) {
    const old = btn.textContent;
    btn.textContent = 'Drawing…';
    try {
      await Promise.all([document.fonts.load('800 80px "Bricolage Grotesque"'), document.fonts.load('700 30px "JetBrains Mono"')]).catch(() => {});
      const W = 1080, H = 1920, c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      const F = (w, s, mono) => `${w} ${s}px ${mono ? '"JetBrains Mono", monospace' : '"Bricolage Grotesque", system-ui, sans-serif'}`;
      const fit = (text, w, size, max, mono) => { let s = size; g.font = F(w, s, mono); while (g.measureText(text).width > max && s > 20) { s -= 2; g.font = F(w, s, mono); } };
      const shape = (path, x, y, sz, color, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sz / 100, sz / 100); g.translate(-50, -50); g.fillStyle = color; g.fill(new Path2D(path)); g.restore(); };
      const p = D.profile;
      g.fillStyle = T.violet.bg; g.fillRect(0, 0, W, H);
      shape(starPath(14, 0.78), 900, 260, 520, T.violet.ac2, 0.2);
      shape(starPath(4, 0.25), 150, 1700, 220, T.violet.ac, 0.3);
      g.strokeStyle = T.violet.ac; g.lineWidth = 18; g.beginPath(); g.arc(-40, 560, 200, 0, Math.PI * 2); g.stroke();
      g.textAlign = 'center';
      g.fillStyle = T.violet.ac; g.font = F(700, 34, true); g.fillText(`CODEFORCES WRAPPED ${D.year}`, W / 2, 150);
      // avatar
      const cx = W / 2, cy = 420, rad = 170;
      g.fillStyle = p.rankColor; g.beginPath(); g.arc(cx, cy, rad + 16, 0, Math.PI * 2); g.fill();
      let drawn = false;
      if (p.avatar) {
        try {
          const img = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = p.avatar; });
          g.save(); g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.clip();
          const s = Math.max((rad * 2) / img.width, (rad * 2) / img.height);
          g.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
          g.restore(); drawn = true;
        } catch {}
      }
      if (!drawn) { g.fillStyle = T.violet.fg; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill(); g.fillStyle = T.violet.bg; g.font = F(800, 160); g.fillText(p.handle[0].toUpperCase(), cx, cy + 56); }
      g.fillStyle = T.violet.fg; fit(p.handle, 800, 110, 960); g.fillText(p.handle, W / 2, 720);
      g.fillStyle = T.violet.ac; fit(D.archetype.title, 700, 54, 960); g.fillText(D.archetype.title, W / 2, 800);
      const cells = [
        ['SOLVED', fmtN(D.totals.solved)], ['SUBMISSIONS', fmtN(D.totals.submissions)],
        ['ACTIVE DAYS', fmtN(D.calendar.activeDays)], ['RATING', D.rating ? `${signed(D.rating.change)} → ${D.rating.end}` : '—'],
        ['TOP TAG', D.tags.top[0]?.tag || '—'], ['LANGUAGE', D.languages.families[0]?.name || '—'],
        ['HARDEST', D.difficulty.hardest ? String(D.difficulty.hardest.rating) : '—'],
        D.compare?.world ? ['WORLD', `#${fmtN(D.compare.world.rank)}`] : ['STREAK', plural(D.calendar.longestStreak.length || 0, 'day')],
      ];
      g.textAlign = 'left';
      cells.forEach(([k, v], i) => {
        const x = 60 + (i % 2) * 490, y = 880 + Math.floor(i / 2) * 210;
        g.fillStyle = 'rgba(255,244,228,0.13)'; g.beginPath(); g.roundRect(x, y, 470, 190, 34); g.fill();
        g.fillStyle = T.violet.fg; g.globalAlpha = 0.75; g.font = F(700, 26, true); g.fillText(k, x + 36, y + 62); g.globalAlpha = 1;
        fit(v, 800, 76, 400); g.fillText(v, x + 36, y + 150);
      });
      g.textAlign = 'center'; g.fillStyle = T.violet.fg; g.globalAlpha = 0.8; g.font = F(700, 30, true);
      g.fillText(location.host || 'codeforces-wrapped.pages.dev', W / 2, 1830); g.globalAlpha = 1;
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const file = new File([blob], `cf-wrapped-${p.handle}-${D.year}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ files: [file], title: 'My Codeforces Wrapped' }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      btn.textContent = 'Saved!';
    } catch (e) {
      console.error(e);
      btn.textContent = 'Failed :(';
    }
    setTimeout(() => (btn.textContent = old), 1800);
  }

  function togglePause() {
    P.userPaused = !P.userPaused;
    $('#pause').textContent = P.userPaused ? '▶' : '❚❚';
  }

  // hold to pause, tap to navigate
  let downAt = 0, downX = 0;
  frame.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button,input,form')) return;
    downAt = performance.now();
    downX = e.clientX;
    P.paused = true;
  });
  frame.addEventListener('pointerup', (e) => {
    if (e.target.closest('a,button,input,form') || !downAt) return;
    const held = performance.now() - downAt;
    downAt = 0;
    P.paused = false;
    if (held > 250) return;
    const rect = frame.getBoundingClientRect();
    go(downX - rect.left < rect.width * 0.3 ? -1 : 1);
  });
  frame.addEventListener('pointerleave', () => { downAt = 0; P.paused = false; });

  slideEl.addEventListener('submit', async (e) => {
    const f = e.target.closest('.rival-form');
    if (!f) return;
    e.preventDefault();
    const msg = slideEl.querySelector('.rival-msg');
    const btn = f.querySelector('button');
    btn.disabled = true;
    try {
      const idx = await loadRival(f.rival.value.trim(), msg);
      P.userPaused = false;
      show(idx);
    } catch (err) {
      msg.textContent = err.message;
      btn.disabled = false;
    }
  });

  slideEl.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'replay') show(0);
    if (act === 'share') shareImage(P.data, b);
    if (act === 'tosummary') show(P.slides.findIndex((s) => s.id === 'summary'));
    if (act === 'rival') {
      const si = P.slides.findIndex((s) => s.id === 'summary');
      if (P.i !== si) show(si);
      requestAnimationFrame(() => {
        const f = slideEl.querySelector('.rival-form');
        if (!f) return;
        f.hidden = false;
        f.rival.focus();
        P.userPaused = true;
      });
    }
    if (act === 'restart') goHome();
    if (act === 'copy') {
      try {
        await navigator.clipboard.writeText(location.href);
        b.textContent = 'Copied!';
      } catch {
        b.textContent = 'Copy failed';
      }
      setTimeout(() => (b.textContent = 'Copy link'), 1600);
    }
  });

  $('#prev').onclick = () => go(-1);
  $('#next').onclick = () => go(1);
  $('#pause').onclick = togglePause;
  $('#close').onclick = () => goHome();
  document.addEventListener('keydown', (e) => {
    if (!$('#story').classList.contains('show') || e.target.closest('input')) return;
    if (e.key === ' ') { e.preventDefault(); togglePause(); }
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Escape') goHome();
    else if (e.key.toLowerCase() === 'p') togglePause();
  });
  // a clicked button keeps focus, and space would press it again: drop focus after mouse clicks
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && e.detail > 0) b.blur();
  });
  document.addEventListener('visibilitychange', () => { P.paused = document.hidden; });

  // ------------------------------------------------------------------ screens
  function screen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('show', s.id === id));
  }
  function goHome() {
    cancelAnimationFrame(P.raf);
    history.pushState(null, '', location.pathname);
    document.getElementById('backdrop').style.removeProperty('--bd');
    screen('landing');
    $('#handle').focus();
  }

  const LOAD_MSGS = [
    'Fetching your submissions…',
    'Counting wrong answers on test 2…',
    'Measuring your rating swings…',
    'Judging your variable names…',
    'Looking for that one TLE…',
    'Sorting your tags in O(n log n)…',
    'Asking the judge nicely…',
    'Replaying your contests…',
    'Rounding up your hacks…',
  ];
  let loadTimers = [];
  function startLoading() {
    screen('loading');
    let n = 1, mi = 0;
    const nEl = $('#load-n'), msg = $('#load-msg');
    msg.textContent = LOAD_MSGS[0];
    loadTimers.push(setInterval(() => { n += 1 + Math.floor(Math.random() * 3); nEl.textContent = n; }, 110));
    loadTimers.push(
      setInterval(() => {
        mi = (mi + 1) % LOAD_MSGS.length;
        msg.textContent = LOAD_MSGS[mi];
        msg.classList.remove('swap');
        void msg.offsetWidth;
        msg.classList.add('swap');
      }, 1700)
    );
  }
  const stopLoading = () => { loadTimers.forEach(clearInterval); loadTimers = []; };

  async function unwrap(handle, year, push = true) {
    $('#err').textContent = '';
    startLoading();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    try {
      const mm = handle.match(/codeforces\.com\/profile\/([^/?#]+)/i);
      if (mm) handle = decodeURIComponent(mm[1]);
      if (!/^[A-Za-z0-9_.\-]{2,24}$/.test(handle)) throw new Error('That does not look like a Codeforces handle.');
      const benchP = BENCH ? Promise.resolve(BENCH) : fetch('/bench.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      let raw;
      try {
        raw = await window.CFApi.fetchUser(handle);
      } catch (e) {
        throw new Error(e.notFound ? `No Codeforces user called "${handle}".` : e.message);
      }
      let data;
      try {
        BENCH = await benchP;
        data = window.CFStats.compute(raw, +year, tz, { problemCounts: BENCH && BENCH.problemCounts });
        data.compare = computeCompare(data, BENCH);
      } catch (e) {
        console.error(e);
        throw new Error('Something broke while crunching the numbers.');
      }
      if (push) history.pushState(null, '', `${location.pathname}?${new URLSearchParams({ handle: data.profile.handle, year })}`);
      else {
        const q = new URLSearchParams(location.search);
        q.set('handle', data.profile.handle);
        history.replaceState(null, '', `${location.pathname}?${q}`);
      }
      stopLoading();
      startStory(data);
      loadContestPerf(data);
      const rival = new URLSearchParams(location.search).get('rival');
      if (rival) loadRival(rival).catch(() => {});
    } catch (e) {
      stopLoading();
      screen('landing');
      $('#err').textContent = e.message;
    }
  }

  // ------------------------------------------------------------------ landing
  const nowYear = new Date().getFullYear();
  const sel = $('#year');
  for (let yy = nowYear; yy >= 2010; yy--) sel.insertAdjacentHTML('beforeend', `<option value="${yy}">${yy}</option>`);
  $('#land-year').textContent = nowYear;
  sel.onchange = () => ($('#land-year').textContent = sel.value);

  const tagsMarquee = ['greedy', 'dp', 'math', 'constructive', 'graphs', 'binary search', 'Accepted', 'WA on test 2', 'TLE', 'data structures', 'brute force', 'implementation', 'hacked!', 'number theory'];
  const track = tagsMarquee.map((x) => `<span>${x}</span><span>✶</span>`).join('');
  $('#land-marquee').innerHTML = track + track;
  $('.land-shapes').innerHTML = [
    ['star', '#ffd84a', 6, 10, 120, 'spin', { n: 12, inner: 0.7, sp: 30 }],
    ['flower', '#ff9bd2', 82, 6, 150, 'spin rev', { sp: 40 }],
    ['ring', '#6b3bff', 76, 60, 180, 'float', { w: 6 }],
    ['spark', '#ff5a3c', 12, 62, 70, 'spin', { sp: 9 }],
    ['dot', '#7fd4ff', 88, 42, 40, 'float', {}],
  ]
    .map(([type, c, x, y, w, cls, o]) => `<div class="shape ${cls}" style="left:${x}%;top:${y}%;width:${w}px;height:${w}px;--sp:${o.sp || 18}s">${SHAPES[type](c, o)}</div>`)
    .join('');

  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const h = $('#handle').value.trim();
    if (h) unwrap(h, sel.value);
  });

  function fromUrl() {
    const q = new URLSearchParams(location.search);
    const h = q.get('handle');
    if (h) {
      const yy = q.get('year') || String(nowYear);
      $('#handle').value = h;
      if ([...sel.options].some((o) => o.value === yy)) sel.value = yy;
      $('#land-year').textContent = sel.value;
      unwrap(h, sel.value, false);
    } else {
      cancelAnimationFrame(P.raf);
      screen('landing');
    }
  }
  window.addEventListener('popstate', fromUrl);
  fromUrl();
})();
