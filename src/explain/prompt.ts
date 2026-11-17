import type { ExplainContext } from './context'

// Task #04 — three candidate prompts. P3 is the one the app uses.
export const PROMPT_P1_NAIVE = `Explain to the student whether the room is available.`

export const PROMPT_P2_FACTS_ONLY = `Explain the room availability result to a student using only the JSON context.
Do not change the decision.`

export const PROMPT_P3_FINAL = `You explain room availability results to students.
Use ONLY the facts in the JSON context. The "decision" field is final:
never decide, question or change availability, and never create or modify bookings.
Make no unsupported claims: do not invent rooms, times, bookings, people, reasons or rules.
If a fact is missing, leave it out instead of guessing.
Be concise and respectful: 1-2 short sentences (max 40 words), plain text, no blame.
Begin with "Available" or "Unavailable", exactly matching "decision".`

export const SYSTEM_INSTRUCTION = PROMPT_P3_FINAL

// The deterministic result and reason code are sent as structured JSON context.
export function buildUserMessage(ctx: ExplainContext): string {
  return `Context:\n${JSON.stringify(ctx, null, 2)}`
}
