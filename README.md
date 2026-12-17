# Codeforces Wrapped

A Spotify-Wrapped-style year summary for any Codeforces handle.

```sh
docker compose up --build
# open http://localhost:8080
```

Deep link: `http://localhost:8080/?handle=tourist&year=2026`

Live: https://codeforces-wrapped.pages.dev

Everything runs in the browser: each visitor calls the Codeforces API from their own IP,
so the site is just static files and scales with no backend.

- `public/cf.js`: Codeforces API client (spaced calls, retries on "Call limit exceeded")
- `public/stats.js`: turns raw API data into the yearly summary (also loadable in Node)
- `public/app.js`, `style.css`, `index.html`: the story player
- `server/server.js`: tiny static server for Docker/local use

Deploy to Cloudflare Pages:

```sh
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler pages deploy public --project-name codeforces-wrapped --branch main
```

Navigation: tap or click the right side to advance and the left side to go back. Hold to pause; arrow keys, space, `P` and `Esc` also work.

## Benchmark (comparisons, world/country rank, top-coder twin)

Precomputed once and shipped as `public/bench.json`, so visitors make no extra calls for it:

```sh
# 1. crawl (~30-40 min, resumable): active rated list, problem counts, top 200 + 40 random users per rank
docker run --rm -v "$PWD/bench":/bench node:22-alpine node /bench/crawl.js
# 2. build public/bench.json for a year
node bench/build.js 2026
```

To refresh, delete `bench/data/` and run both steps again. Comparisons only show when the
selected year matches the benchmark year.
