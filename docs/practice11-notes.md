# Practice #11 — "Explain availability" (notes for the report)

## Changed / added files (commit after tag `baseline`)
| File | What |
|---|---|
| `src/validation.ts` (new) | AC3: rejects empty, malformed, overly long (> 4 chars) and > 1440 input before the checker |
| `src/explain/context.ts` (new) | Builds minimal structured context: room, now, requested slot, decision, reason code, conflicting booking |
| `src/explain/prompt.ts` (new) | Task #04: system instruction + JSON user message |
| `src/explain/adapter.ts` (new) | `ExplainAdapter` interface + `MockExplainAdapter` (text only from structured data) |
| `src/explain/explainService.ts` (new) | Timeout (3 s), error / no-key fallback (AC4), output validator (AC2) |
| `src/explain/demoAdapters.ts` (new) | Faulty adapters to demo/test: slow, error, no key, contradicting, inventing |
| `src/App.tsx` | Validation before check; "Explain availability" button; separate AI box (AC5) |
| `src/index.css` | Styles for confirmed status vs. AI explanation vs. fallback |
| `src/validation.test.ts`, `src/explain/explain.test.ts` (new) | 29 new tests |

**Not changed (AC1):** `src/booking.ts`, `src/booking.test.ts`, `src/data.ts` — `git diff baseline -- src/booking.ts` is empty.

## Results after the change
- `npm test` — 3 files, 38 tests passed (9 baseline + 29 new)
- `npm run build` — success
- `npm run lint` — 0 warnings, 0 errors

## Acceptance criteria → evidence
| AC | How it is met | Test |
|---|---|---|
| AC1 | Checker untouched; LLM only receives a copy of the result | baseline tests still pass; `does not change the room or bookings` |
| AC2 | Validator: first word must match decision, no times outside the context, ≤ 300 chars | `rejects a contradicting explanation`, `rejects invented booking details` |
| AC3 | `parseRequest` runs before `checkAvailability`; no check, no LLM call on bad input | `validation.test.ts` |
| AC4 | No key / error / timeout → fixed fallback text, confirmed status stays visible | `safe fallback (AC4)` tests |
| AC5 | Status card "Confirmed by booking rules" vs dashed purple card "AI-generated explanation · not a booking confirmation" | screenshots |

## Inspection of generated changes
- No real network calls (`fetch`) and no API key in the client.
- A real LLM adapter must run server-side; the UI only receives validated text.
- Stale explanations are discarded when inputs change (request id check in `App.tsx`).
