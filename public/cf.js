// Browser-side Codeforces API client. Every visitor calls Codeforces from their own IP,
// so the ~1 call / 2 s limit applies per visitor, not to the whole site.
(function (root) {
  'use strict';

  const API = 'https://codeforces.com/api/';
  const MIN_GAP_MS = 1100;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let lastCall = 0;
  const cache = new Map();

  class CfError extends Error {
    constructor(message, notFound = false) {
      super(message);
      this.notFound = notFound;
    }
  }

  async function call(method, params) {
    const url = API + method + '?' + new URLSearchParams(params).toString();
    if (cache.has(url)) return cache.get(url);
    for (let attempt = 0; attempt < 5; attempt++) {
      const wait = lastCall + MIN_GAP_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastCall = Date.now();
      let res;
      try {
        const r = await fetch(url);
        res = await r.json().catch(() => ({ status: 'FAILED', comment: `HTTP ${r.status}` }));
      } catch (e) {
        res = { status: 'FAILED', comment: 'network' };
      }
      if (res.status === 'OK') {
        cache.set(url, res.result);
        return res.result;
      }
      const comment = res.comment || 'Unknown Codeforces error';
      if (/not found/i.test(comment)) throw new CfError(comment, true);
      if (attempt < 4 && /limit exceeded|HTTP 5\d\d|HTTP 429|network/i.test(comment)) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      throw new CfError(comment === 'network' ? "Couldn't reach Codeforces. Is it down?" : comment);
    }
    throw new CfError('Codeforces is busy right now, try again in a minute.');
  }

  async function fetchUser(handle, onStep, opts = {}) {
    const step = (s) => onStep && onStep(s);
    step('info');
    const [info] = await call('user.info', { handles: handle });
    step('rating');
    const rating = await call('user.rating', { handle: info.handle });
    step('status');
    const status = await call('user.status', { handle: info.handle });
    step('blogs');
    let blogs = [];
    if (!opts.skipBlogs) try {
      blogs = await call('user.blogEntries', { handle: info.handle });
    } catch {
      blogs = [];
    }
    return { info, rating, status, blogs };
  }

  root.CFApi = { fetchUser, call, CfError };
})(self);
