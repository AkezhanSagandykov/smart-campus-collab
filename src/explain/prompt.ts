import type { ExplainContext } from './context'

// Task #04 — short system instruction that limits the model to supplied facts.
export const SYSTEM_INSTRUCTION = `You explain room availability results to students.
Use ONLY the facts in the JSON context. The "decision" field is final:
never decide, question or change availability, and never create or modify bookings.
Do not invent rooms, times, bookings, people or rules. If a fact is missing, do not guess.
Reply in 1-2 short, friendly sentences (max 40 words), plain text.
Begin with "Available" or "Unavailable", exactly matching "decision".`

// The deterministic result and reason code are sent as structured JSON context.
export function buildUserMessage(ctx: ExplainContext): string {
  return `Context:\n${JSON.stringify(ctx, null, 2)}`
}
