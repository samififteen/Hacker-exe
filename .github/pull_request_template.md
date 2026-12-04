## What and why

<!-- One or two sentences. What changes for the player? -->

## Changes

-

## Checks

- [ ] `npm run typecheck`
- [ ] `npm test` (new simulation behaviour has a Vitest test)
- [ ] `npm run build`
- [ ] Backend: `python -m pytest backend/tests -q` (only if `backend/` changed)

## Simulation boundary

- [ ] No host command execution, real network access, DNS, filesystem access or credential collection was added.
- [ ] Progress still comes from facts resolved by `src/sim/engine.ts`; no direct XP or completion writes.

## Screenshots

<!-- For UI changes: before / after. Delete this section if not applicable. -->
