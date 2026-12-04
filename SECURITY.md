# Security Policy

## What this project is

Hacker.exe is a **simulation**. It is designed so that nothing it does can touch a real system:

- Commands are resolved through an explicit allowlist in `src/sim/terminal.ts`; shell operators and substitution characters are rejected before parsing.
- `scan` only accepts subnets present in the in-memory network model. The simulation core performs no DNS lookup, socket connection or HTTP request.
- The virtual filesystem is reconstructed in memory, with path traversal clamped to the simulation root.
- All hosts, services, logs, hashes and credentials are fictional.

A report that says "the terminal can run real commands" is therefore a security bug and we want to hear about it.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Use GitHub's private reporting flow: **Security → Report a vulnerability** on this repository.

Include:

- affected file or feature,
- a minimal reproduction (command typed, save file if relevant),
- the impact you believe it has,
- the version or commit you tested.

You can expect an acknowledgement within a few days. Because this is a single-maintainer hobby project, please allow reasonable time before public disclosure.

## Scope

In scope:

- escaping the simulation model (host command execution, real network access, real filesystem access),
- bypassing the fact system to grant progress, achievements or ranks,
- XSS or injection through terminal output, report fields or imported save data,
- authentication or per-user data-isolation flaws in `backend/`.

Out of scope:

- the fact that the game *depicts* hacking,
- spoilers published in the walkthrough PDF,
- vulnerabilities in optional third-party services you deploy yourself.

## Supported versions

The `main` branch is the supported version. There are no maintained release branches.
