# Stone Unknown · Automation Control Room

Maps every monday.com automation and email on the DJ Overview board (1691336670). Full handover in `CLAUDE.md`.

## Run locally
```bash
cp .env.example .env   # add your monday API token
node --env-file=.env server.js
```
Open http://localhost:3000. Node 20 or newer for `--env-file`; on Node 18 export the variables first.

## Deploy on Railway
1. New project → Deploy from GitHub repo → this repo.
2. Variables: `MONDAY_API_TOKEN` (required), `APP_PASSWORD` (recommended, the page shows client names and emails).
3. Railway sets `PORT`. Start command is `node server.js` (see `railway.json`).

## How live data works
The page posts GraphQL to `/api/monday`. The server adds the token and forwards to `https://api.monday.com/v2`. Mutations are blocked, so the tool stays read only.

## Versions
Every update bumps the version, adds a `VERSIONS` entry in `index.html`, and saves a copy to `versions/automation-map-vX.Y.html`.
