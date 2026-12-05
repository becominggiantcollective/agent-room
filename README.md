# Agent Rooms

Phone-first spatial campus for **Cursor cloud agents** and **Grok bots**: walk the map, enter a room, see live stations, approve in place, glance a weekly **% battery** with who burns most (team → bot) in **tokens**.

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` at ~390px width.

## Live feeds (dual adapters)

| Feed | Adapter | Required to go live |
|------|---------|---------------------|
| Cursor | `src/seams/cursorAdapter.ts` | `CLOUD_AGENTS_API_KEY` |
| Grok | `src/seams/grokAdapter.ts` | `GROK_BOT_API_KEY` + `GROK_BOT_BASE_URL` |

Missing credentials → mock wings stay visible (campus still demos). Secrets are read **server-side** only (`/api/campus`, Vite middleware, Cursor publish host functions). Never prefix secrets with `VITE_`.

### Secrets (bind in Cursor publish / dashboard)

| Name | Purpose |
|------|---------|
| `CLOUD_AGENTS_API_KEY` | Cursor Dashboard → API Keys (Cloud Agents API). `CURSOR_*` names are reserved by Cursor publish binding, so use this alias. |
| `GROK_BOT_API_KEY` | Grok Bot / bridge API key |

### Config env (optional, not secrets)

| Name | Purpose |
|------|---------|
| `CURSOR_API_BASE` | Default `https://api.cursor.com` |
| `GROK_BOT_BASE_URL` | Bridge base URL; app calls `GET {base}/bots` |
| `GROK_SETUP_REPO` | Repo/link from Grok setup pitch |
| `GROK_CONNECTIONS` | Connections list/ids (comma or JSON) |

Grok setup flow mirrored: **repo/link → key → connections**.

## Scripts

- `npm run dev` — local preview + `/api/campus`
- `npm run build` — production build
- `npm run preview` — serve build
