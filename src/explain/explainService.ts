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

const TIME_PATTERN = /\b\d{1,2}:\d{2}\b/g

// AC2: the explanation must agree with the deterministic result and must not
// mention any time that is not in the supplied context.
export function validateExplanation(text: string, ctx: ExplainContext): boolean {
  const clean = text.trim()
  if (clean === '' || clean.length > MAX_EXPLANATION_LENGTH) return false

  const lower = clean.toLowerCase()
  if (ctx.decision === 'AVAILABLE') {
    if (!lower.startsWith('available')) return false
    if (lower.includes('unavailable') || lower.includes('not available')) return false
  } else if (!lower.startsWith('unavailable')) {
    return false
  }

  const allowedTimes = new Set([
    ctx.now,
    ctx.requested.start,
    ctx.requested.end,
    '00:00',
    '24:00',
    ...(ctx.conflictingBooking ? [ctx.conflictingBooking.start, ctx.conflictingBooking.end] : []),
  ])
  const mentioned = clean.match(TIME_PATTERN) ?? []
  return mentioned.every((t) => allowedTimes.has(t.padStart(5, '0')))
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
