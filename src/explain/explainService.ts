import type { ExplainAdapter } from './adapter'
import type { ExplainContext } from './context'
import { SYSTEM_INSTRUCTION, buildUserMessage } from './prompt'

export const FALLBACK_TEXT =
  'An explanation is not available right now. The confirmed status above is the official result.'
export const MAX_EXPLANATION_LENGTH = 300
export const DEFAULT_TIMEOUT_MS = 3000

export type FallbackReason = 'NO_KEY' | 'TIMEOUT' | 'ERROR' | 'REJECTED_OUTPUT'

export type Explanation =
  | { source: 'generated'; text: string }
  | { source: 'fallback'; text: string; reason: FallbackReason }

// F1 fix: wording that states the opposite verdict anywhere in the text.
const SAYS_FREE =
  /\b(?:is|are|it's|looks|now) (?:actually |still |completely )?(?:free|open|available)\b|\bgo ahead\b|\byou can (?:book|reserve|use)\b|\bcan be booked\b|\bfree to (?:book|use)\b/i
const SAYS_TAKEN =
  /\bunavailable\b|\bnot (?:available|free|open)\b|\b(?:taken|reserved|occupied)\b|\b(?:already|currently) booked\b|\bbooked by\b|\bcannot\b|\bcan't\b|\bsadly no\b|\boverlaps?\b|\bblocked\b/i

// F2 fix: the context contains no people, events or clock words, so any of them is unsupported.
const UNSUPPORTED_CUES =
  /\b(?:prof(?:essor)?|dr|mr|mrs|ms|teacher|lecturer|instructor|dean|seminar|lecture|class|exam|meeting)\b|\b(?:a\.?m\.?|p\.?m\.?|noon|midnight|morning|afternoon|evening|tonight|tomorrow|yesterday|o'clock)\b/i
const ROOM_ID = /\b[A-Z]{1,3}-?\d{2,4}\b/
const TIME_TOKEN = /\b(\d{1,2})[:.](\d{2})\b/g
const NUMBER_TOKEN = /\d+/g

// AC2: the explanation must agree with the deterministic result and may only
// mention facts (room, times, rule values) that are in the supplied context.
export function validateExplanation(text: string, ctx: ExplainContext): boolean {
  const clean = text.trim()
  if (clean === '' || clean.length > MAX_EXPLANATION_LENGTH) return false

  // 1. Verdict: first word must match, and no opposite-verdict wording anywhere (F1).
  const lower = clean.toLowerCase()
  if (ctx.decision === 'AVAILABLE') {
    if (!lower.startsWith('available') || SAYS_TAKEN.test(clean)) return false
  } else if (!lower.startsWith('unavailable') || SAYS_FREE.test(clean)) {
    return false
  }

  // 2. No people, events or clock words that the context does not contain (F2).
  if (UNSUPPORTED_CUES.test(clean)) return false

  // 3. Every room id, time and number must come from the context (F2).
  let rest = clean.split(ctx.room).join(' ')
  if (ROOM_ID.test(rest)) return false

  const allowedTimes = new Set([
    ctx.now,
    ctx.requested.start,
    ctx.requested.end,
    ctx.limits.dayStart,
    ctx.limits.dayEnd,
    ...(ctx.conflictingBooking ? [ctx.conflictingBooking.start, ctx.conflictingBooking.end] : []),
  ])
  for (const [, h, m] of rest.matchAll(TIME_TOKEN)) {
    if (!allowedTimes.has(`${h.padStart(2, '0')}:${m}`)) return false
  }
  rest = rest.replace(TIME_TOKEN, ' ')

  const allowedNumbers = new Set([String(ctx.limits.maxDurationMinutes)])
  return (rest.match(NUMBER_TOKEN) ?? []).every((n) => allowedNumbers.has(n))
}

class TimeoutError extends Error {}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError()), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

// AC4: no key, timeout or error never breaks the page — it returns a safe fallback.
// The service only reads the context; it cannot change availability or bookings.
export async function explainAvailability(
  ctx: ExplainContext,
  adapter: ExplainAdapter | null,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Explanation> {
  if (!adapter) return { source: 'fallback', text: FALLBACK_TEXT, reason: 'NO_KEY' }
  try {
    const text = await withTimeout(
      adapter.explain(SYSTEM_INSTRUCTION, buildUserMessage(ctx), ctx),
      timeoutMs,
    )
    if (!validateExplanation(text, ctx)) {
      return { source: 'fallback', text: FALLBACK_TEXT, reason: 'REJECTED_OUTPUT' }
    }
    return { source: 'generated', text: text.trim() }
  } catch (err) {
    const reason: FallbackReason = err instanceof TimeoutError ? 'TIMEOUT' : 'ERROR'
    return { source: 'fallback', text: FALLBACK_TEXT, reason }
  }
}
