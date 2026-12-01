# Smart Campus — Room Availability Checker

A single-page React + TypeScript app that checks whether one study room (A101) is free for a requested interval.
All bookings are fictional. There is no login, no database and no backend.

It is used in the AI-Driven Software Engineering practices. Practice #13 uses this repository to practise the full team
workflow: issue → branch → commit → pull request → review → merge.

## Setup

Requirements: Node.js 20 or newer (tested with Node.js 22.23.4, npm 10.9.9) and git.

```bash
git clone https://github.com/AkezhanSagandykov/smart-campus-collab.git
cd smart-campus-collab
npm ci            # installs the exact versions from package-lock.json
```

## Run

```bash
npm run dev       # open the printed http://localhost:5173 URL
```

Times are entered as minutes after midnight (540 = 09:00, 1440 = 24:00).

## Test, build, lint

Run all three before and after every change. CI (`.github/workflows/ci.yml`) runs the same commands on every push and pull request.

```bash
npm test          # Vitest unit tests
npm run build     # type-check (tsc -b) + production build into dist/
npm run lint      # Oxlint
```

## Acceptance criteria (shared)

| ID | Criterion |
|---|---|
| AC1 | Start time is in the future. |
| AC2 | Duration is > 0 and ≤ 120 minutes. |
| AC3 | Overlapping bookings are unavailable. |
| AC4 | A blocked room is unavailable. |
| AC5 | The result is clear; bookings remain unchanged. |
| AC6 | Invalid inputs show understandable feedback. |

## Where things are

| Path | What it is |
|---|---|
| `src/booking.ts` | `checkAvailability()`: the booking rules and the single source of truth for decisions |
| `src/validation.ts` | Parses and validates the three input fields |
| `src/App.tsx` | The UI |
| `src/data.ts` | Fictional room and bookings |
| `src/explain/` | "Explain availability" feature from Practice #11 (mock LLM adapter) |
| `AGENTS.md` | Rules for AI coding assistants working in this repository |
| `docs/` | Practice notes, agent task plan, review log |
| `evidence/` | Saved test outputs and screenshots |

## How we work

1. Open an issue first, with current behaviour, expected behaviour and acceptance criteria.
2. Create a branch from `main`, for example `fix/duration-feedback`. Never commit directly to `main`.
3. Make small commits that reference the issue (`refs #1`, `fixes #1`).
4. Open a pull request into `main`, link the issues, and attach test evidence.
5. A human reviewer reads the diff, comments, and records a decision. Merge only when CI passes and the review gate is met.

No secrets, real personal data or production credentials belong in this repository. `.gitignore` excludes `.env*`, keys,
`node_modules/`, `dist/` and coverage output.
