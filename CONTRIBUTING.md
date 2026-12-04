# Contributing to Hacker.exe

Thanks for wanting to help. This project is a self-contained hacking *simulation*: every command, host, log and credential is fictional and lives in the simulation model, never on the player's machine.

## Ground rules

1. **No real-world capability.** Nothing in this repo may execute host commands, open sockets, resolve DNS, scan addresses, or read real files. PRs that add a real shell, network call or credential collection will be closed.
2. **Facts, not flags.** Progress must be derived from discovered facts (`scan:…`, `puzzle:…`, `report:…`) resolved by `src/sim/engine.ts`. Do not add a button that sets XP or completes an objective directly.
3. **Keep the simulation core framework-free.** `src/sim/**` must stay pure TypeScript with no DOM, React or Node APIs (standard `TextEncoder`/`atob`-equivalents are fine). It is unit-tested headlessly.

## Getting started

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck
npm test
```

Backend (optional):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pytest tests -q
```

## Definition of done for a PR

- `npm run typecheck`, `npm test` and `npm run build` pass.
- New simulation behaviour comes with a Vitest test in `tests/`.
- User-facing strings are clear, and new UI respects the existing design tokens (`src/index.css`, Tailwind theme).
- No new runtime dependency without a note in the PR explaining why the standard library or an existing package is not enough.
- `README.md` is updated only when behaviour users rely on changes.

## Commit messages

Short imperative subject line, then a body explaining *why*. Conventional-commit prefixes (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) are welcome but not required.

## Reporting bugs

Use the issue templates. For a gameplay bug, include your rank/mission, the exact command or click, and what you expected. A save export from **Settings → Export save** helps a lot. Please do not paste real personal data into an issue.
