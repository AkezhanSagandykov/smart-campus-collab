# Repository instructions (for humans and AI coding assistants)

Smart Campus Room Availability Checker — a single-page React + TypeScript app.

## Scope
- One room, fictional bookings, no login, no database, no backend.
- Times are integer minutes after midnight (0–1440).

## Source of truth
- `src/booking.ts` → `checkAvailability(room, start, end, now)` decides availability.
- Do not change its rules or its tests unless the task explicitly asks for it.
- UI lives in `src/App.tsx`; sample data in `src/data.ts`.

## Commands
- `npm test` — unit tests (Vitest)
- `npm run build` — type-check and production build
- `npm run lint` — Oxlint

Run all three before and after every change. Keep changes small and list every changed file.

## Collaboration rules (Practice #13)
- Work only on a feature branch (`fix/...`, `test/...`, `agent/...`). Never commit or push to `main`.
- Every change starts from an issue; reference it in each commit message (`refs #N` / `fixes #N`).
- Deliver a pull request with the diff, the commands you ran and their output. A human reviews and merges; agents never merge.
- No secrets, tokens, real personal data, production access or deployment. Use the fictional data in `src/data.ts` only.
