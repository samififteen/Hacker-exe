<div align="center">

# Hacker.exe

**A cinematic hacking simulation you can actually play.** A fictional network, a real command interpreter, five chained missions — and no harm to any real machine.

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](vite.config.ts)
[![Tests](https://img.shields.io/badge/tests-63%20passing-2ea44f)](tests)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

### [▶ Play it live → hacker-exe.vercel.app](https://hacker-exe.vercel.app/)

No install, no sign-up — the whole simulation runs in the browser.

[Quick start](#quick-start) · [Technical documentation](docs/Hacker-EXE-Complete-Documentation.pdf) · [Walkthrough (spoilers)](docs/Hacker-EXE-Walkthrough-Guide.pdf) · [Screens](#screens)

<img src="docs/screenshots/landing.png" alt="Hacker.exe landing page" width="100%" />

</div>

> **Simulation only.** No host command is executed, no public address is scanned, no socket is opened, no real credential is collected. The terminal, filesystem, hosts and logs are an internal model — enforced in code, not just documented. See [Simulation boundaries](#simulation-boundaries).

<img src="docs/screenshots/workstation.png" alt="Workstation with terminal, mission and network windows" width="100%" />

**Complete technical documentation:** [`docs/Hacker-EXE-Complete-Documentation.pdf`](docs/Hacker-EXE-Complete-Documentation.pdf) — architecture, the fact-driven progression model, every technology choice and the alternatives rejected, security boundaries, data model, testing evidence and appendices. The editable source is [`docs/documentation.html`](docs/documentation.html).

**Walkthrough & solution guide (spoilers):** [`docs/Hacker-EXE-Walkthrough-Guide.pdf`](docs/Hacker-EXE-Walkthrough-Guide.pdf) — every mission step by step with 13 annotated screenshots, all report answers, credentials, the 100% achievement checklist and troubleshooting. Editable source: [`docs/walkthrough.html`](docs/walkthrough.html).

---

## Contents

- [What you can do](#what-you-can-do)
- [Screens](#screens)
- [Quick start](#quick-start)
- [Production build](#production-build)
- [Optional backend API](#optional-backend-api)
- [Docker](#docker)
- [Deployment](#deployment)
- [Testing](#testing)
- [Mission walkthrough](#mission-walkthrough)
- [Terminal reference](#terminal-reference)
- [Progression](#progression)
- [Architecture](#architecture)
- [Simulation boundaries](#simulation-boundaries)
- [Easter eggs](#easter-eggs)
- [Contributing](#contributing)
- [License](#license)

---

## What you can do

- **Operate a real command interpreter.** `xterm.js` is only the renderer: parsing, argument validation, completion, history, colours and every response come from the custom simulation engine.
- **Explore an isolated fictional filesystem.** Move around `/home/ghost`, `/var/vault`, `/var/log`, `/etc` and `/ghost`; read evidence, inspect metadata and create directories.
- **Recon a fictional topology.** Scan only modelled subnets (`10.0.4.0/24`, `10.0.9.0/24`, `10.0.0.0/24`), inspect services, authenticate to hosts, trace routes and reveal hidden relays by discovery.
- **Solve five chained missions.** Each objective is a discovered fact (`scan:…`, `inspect:…`, `puzzle:…`, `logs:…`, `report:…`), so progress cannot be faked with a button.
- **Work the cipher lab.** Caesar, Vigenère, base64, binary and hex codecs, hash identification, password-strength analysis, mission ciphers and randomised practice.
- **Reconstruct forensic incidents.** A seeded generator produces consistent logs, suspects and a timeline; you submit a source and a persistence event and are graded.
- **Progress.** XP, levels, seven ranks, twelve achievements (two secret), a leaderboard of fictional rivals, statistics and local persistence.
- **Make it yours.** Five accent themes, terminal font sizing, sound and effects toggles, CRT toggle and save export.

## Screens

| Route | Purpose |
| --- | --- |
| `/` | Cinematic landing page with a Three.js core, boot sequence and campaign preview |
| `/#/dashboard` | Operator profile, XP/rank, next objective, mission progress, activity |
| `/#/workspace` | Draggable/resizable workstation: multiple terminals, mission, network, status, activity and profile windows |
| `/#/missions` | Mission briefs, objective checklists, hints, validated report submission |
| `/#/network` | React Flow topology with device inspector, events and subnet coverage |
| `/#/crypto` | Codec workbench, mission ciphers, practice generator, hash and password tools |
| `/#/forensics` | Generated incident logs, timeline reconstruction and findings submission |
| `/#/achievements` | Achievement matrix, career progression, statistics and leaderboard |
| `/#/settings` | Themes, audio, accessibility, save export, progress reset |

The app uses a hash router, so it works on plain static hosting with no rewrite rules.

## Quick start

Requirements: **Node.js 20+** and npm.

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. Progress is saved in `localStorage` under `hacker.exe.save.v1`.

To reset, use **Settings → Reset progress** or run `localStorage.removeItem('hacker.exe.save.v1')` in the browser console.

## Production build

```bash
npm run build     # typecheck + vite build → dist/
npm run preview
```

## Optional backend API

The simulation is local-first and fully playable without a server. A FastAPI service is included for deployments that want server-side accounts, JWT sessions and PostgreSQL persistence of the same progression model.

```bash
cd backend
python -m venv .venv
 source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # set JWT_SECRET
uvicorn app.main:app --reload --port 8000
```

By default it uses SQLite (`sqlite:///./hacker.db`) for a zero-setup local run. Set `DATABASE_URL=postgresql+psycopg://user:pass@host:5432/db` for PostgreSQL. Tables are created and reference data seeded on startup.

### API surface

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | – | Liveness + environment |
| POST | `/api/auth/register` | – | Create account, returns JWT |
| POST | `/api/auth/login` | – | Returns JWT |
| GET | `/api/me` | Bearer | User, profile, unlocked achievements |
| PUT | `/api/progress` | Bearer | Sync XP, facts, puzzles, missions, settings, achievements |
| GET | `/api/missions` | – | Seeded missions |
| GET / PUT | `/api/missions/progress`, `/api/missions/{id}/progress` | Bearer | Per-user mission state |
| GET / POST | `/api/terminal/sessions` | Bearer | Terminal sessions |
| GET / POST | `/api/terminal/sessions/{id}/history` | Bearer | Command history, ownership enforced |
| GET | `/api/achievements`, `/api/achievements/me` | mixed | Catalogue / unlocked |
| GET | `/api/challenges` | – | Practice challenges |
| POST | `/api/challenges/{id}/attempt` | Bearer | Validate answer, award XP once |
| GET | `/api/networks` | – | Seeded fictional topologies |
| GET / POST | `/api/reports` | Bearer | Saved mission reports |
| GET | `/api/leaderboard` | – | Top operators by XP |
| GET | `/api/stats` | – | Fictional aggregate stats |

Passwords are hashed with PBKDF2-HMAC-SHA256 (260k iterations, per-user salt). Tokens are signed HS256 JWTs with issuer and expiry validation. Every progress and history query is scoped to the authenticated user.

### Database schema

`users`, `player_profiles`, `missions`, `mission_progress`, `terminal_sessions`, `terminal_history`, `achievements`, `player_achievements`, `challenges`, `challenge_attempts`, `simulated_networks`, `saved_reports`.

Relationships use cascading deletes from `users`; indexes cover email, handle, progress lookups, session history and report timestamps, with unique constraints on mission progress per user/mission and achievements per user.

## Docker

```bash
docker compose up --build
```

- Frontend: <http://localhost:8080> (nginx, SPA + `/api` proxy)
- API: <http://localhost:8000/api/health>
- PostgreSQL 16 with a named volume
- Optional Redis profile: `docker compose --profile cache up --build`

Set a real `JWT_SECRET` in the environment or a `.env` file next to `docker-compose.yml` before exposing the API. The frontend container never contains secrets.

## Deployment

- **Frontend — Vercel (live at <https://hacker-exe.vercel.app/>):** import the repository; `vercel.json` sets the Vite build, output directory and asset caching. No environment variables required, because the game needs no server. The hash router means deep links such as `/#/workspace` work on plain static hosting.
- **Backend — Render (optional):** the deployed frontend is fully self-contained and never calls the API; this service exists only for deployments that want server-side accounts and progress sync. `render.yaml` provisions the Python service and PostgreSQL database, generates `JWT_SECRET` and wires `DATABASE_URL`. Set `FRONTEND_ORIGIN` to your deployed frontend origin (`https://hacker-exe.vercel.app`) or CORS will reject browser requests.
- **CI:** `.github/workflows/ci.yml` typechecks and tests the frontend, runs backend API tests, builds the production bundle and both Docker images.

## Testing

```bash
npm run typecheck   # strict TypeScript
npm test            # 53 Vitest simulation tests
npm run build       # production build
npm run test:e2e    # Playwright (requires: npx playwright install chromium)

cd backend
python -m pytest tests -q   # 10 API tests on an isolated in-memory database
```

Coverage focuses on the parts that matter:

- **Terminal** — discovery gating, password auth, decrypt keys, trace routes, hidden files, tab completion, history, and rejection of unknown commands and shell metacharacters (`; & | > < $ backtick`).
- **Filesystem** — path normalisation, no escape outside the simulation root, dotfile visibility, directory creation.
- **Crypto** — cipher/codec round-trips, unicode base64, hash length identification, password strength, and proof that each mission cipher decodes to its answer.
- **Missions/progression** — XP awarded exactly once, mission completion facts, sequential unlocking, practice achievements, report answer validation.
- **Forensics** — deterministic seeded cases, internally consistent evidence and finding validation.
- **Network** — hidden node discovery and edge visibility.
- **API** — auth, 401s, per-user isolation, challenge XP, private terminal history and reports.

## Mission walkthrough

<details>
<summary>Spoiler-light guide (expand only if stuck)</summary>

1. **The Forgotten Server** — `scan 10.0.4.0/24`, `inspect db-01`, read the notes, solve the Caesar cipher in the Cipher Lab, then `connect db-01 --password <phrase>`. Report the PostgreSQL port.
2. **The Encrypted Archive** — `ls /var/vault`, `cat /var/vault/README.md`, `analyze /var/vault/archive.enc`, decode `key.b64` as base64, then `decrypt /var/vault/archive.enc <key>`.
3. **Operation Ghost Signal** — `scan 10.0.9.0/24`, `logs --net`, `analyze beacon`, `trace 172.31.9.13`, `inspect ghost-relay`. Report the beacon port.
4. **Digital Forensics** — `logs --auth`, then open the Forensics Lab. Identify the brute-force source and the account-creation persistence event. Submit the source IP from `/var/log/auth.log`.
5. **The Final Protocol** — close the mirror core: `scan 10.0.0.0/24`, `inspect core-01`, solve the Vigenère passphrase (key `ghost`), `decrypt /ghost/final.vault <passphrase>`.

</details>

## Terminal reference

| Category | Commands |
| --- | --- |
| General | `help [cmd]`, `clear`, `whoami`, `date`, `history`, `status`, `exit` |
| Filesystem | `ls [-a]`, `cd`, `pwd`, `cat`, `mkdir`, `tree` |
| Simulation | `scan <subnet>`, `connect <host> [--password …]`, `disconnect`, `inspect <host\|path>`, `analyze <beacon\|host\|file>`, `decrypt <file> <key>`, `crack <target>`, `trace <ip>` |
| System | `processes`, `memory`, `uptime`, `logs [--net\|--auth\|--ghost\|--all]`, `theme <name>`, `neofetch` |

Tab completes commands, paths, discovered hosts, log flags and themes. `↑`/`↓` walk this session's history. `Ctrl+C` cancels a line, `Ctrl+L` clears.

## Progression

| Rank | XP |
| --- | --- |
| Script Kiddie | 0 |
| Terminal Explorer | 250 |
| Junior Analyst | 800 |
| Security Specialist | 1,600 |
| Cyber Operative | 2,600 |
| Elite Hacker | 4,000 |
| Ghost Protocol | 6,000 |

XP comes from mission objectives, completion bonuses, puzzle solves, practice challenges and achievements. Levels advance every 250 XP. All progress, settings and the generated forensic seed persist locally.

## Architecture

```
src/
  sim/            pure simulation core (no DOM, no network)
    terminal.ts   allowlisted command interpreter + completion
    fs.ts         isolated virtual filesystem and seed content
    network.ts    hosts, services, discovery visibility
    crypto.ts     codecs, ciphers, hashes, puzzles, challenges
    missions.ts   five missions, objectives and reports
    forensics.ts  seeded incident generator + validation
    engine.ts     fact → objective → mission → achievement resolution
    progression.ts ranks and levels
    achievements.ts, leaderboard.ts
  state/game.tsx  React context, localStorage persistence, theming
  components/     terminal pane, workstation windows, React Flow graph, UI
  pages/          landing, dashboard, workspace, missions, network, crypto,
                  forensics, achievements, settings
backend/app/      FastAPI, SQLAlchemy models, JWT auth, seed data
tests/            Vitest simulation tests
backend/tests/    Pytest API tests
e2e/              Playwright gameplay tests
```

Design notes:

- **Facts are the only source of truth.** Terminal commands, puzzle solves and lab findings add serialisable fact strings. The engine derives objectives, mission completion and achievements, so reloading a save restores exact progress.
- **The simulation core is framework-free.** It is unit-testable without a DOM and contains no browser or Node APIs beyond standard encoding primitives.
- **Visualisations are optional layers.** React Flow renders the topology, D3 shapes the sparkline, Three.js draws the landing core, and Canvas/CSS drive the CRT atmosphere.

## Simulation boundaries

These are enforced in code, not just documented:

- Commands are resolved through an explicit allowlist; unknown input is rejected with *command not found*.
- Shell operators and substitution characters are refused before parsing.
- `scan` accepts only subnets present in the model; there is no DNS, socket or HTTP call anywhere in the simulation core.
- `connect` and `crack` only manipulate local model state; external relays are observe-only; `crack` prints a simulated attempt that intentionally fails.
- The filesystem is reconstructed in memory; there is no host `fs` access and path traversal is clamped to the simulation root.
- No uploaded file, script or external payload is ever executed.
- All credentials, hashes, logs and timestamps are fictional.

## Easter eggs

There are hidden commands, a hidden file and a couple of secret achievements. They are not listed here. Try reading between the lines, and check `/home/ghost` with `ls -a`.

## Contributing

Issues and pull requests are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first — the important rule is that nothing added to this repo may execute real commands, open sockets or collect real credentials. Security problems go through [`SECURITY.md`](SECURITY.md), never a public issue.

If this project was useful or fun, a ⭐ helps other people find it.

## License

[MIT](LICENSE) — use it, fork it, teach with it. All hosts, networks, logs and credentials inside it are fictional.

---

**Hacker.exe** is an entertainment and educational simulation. Learn the reasoning — Caesar falls to frequency analysis, base64 is not encryption, a burst of failed logins followed by a success is a pivot — then leave the targets in the simulation.
