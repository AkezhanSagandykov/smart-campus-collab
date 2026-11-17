import { DAY_END, MAX_DURATION, type AvailabilityResult, type ReasonCode, type Room } from '../booking'
import type { ParsedRequest } from '../validation'
import { formatMinutes } from '../time'

// Minimal, structured context for the LLM: only the facts it needs.
// No other bookings, no labels, no personal data.
export type ExplainContext = {
  room: string
  now: string
  requested: { start: string; end: string }
  decision: 'AVAILABLE' | 'UNAVAILABLE'
  reasonCode: ReasonCode
  conflictingBooking?: { start: string; end: string }
  // Rule values come from booking.ts so the explanation cannot drift from the checker.
  limits: { maxDurationMinutes: number; dayStart: string; dayEnd: string }
}

export function buildExplainContext(
  room: Readonly<Room>,
  request: ParsedRequest,
  result: AvailabilityResult,
): ExplainContext {
  const ctx: ExplainContext = {
    room: room.name,
    now: formatMinutes(request.now),
    requested: { start: formatMinutes(request.start), end: formatMinutes(request.end) },
    decision: result.available ? 'AVAILABLE' : 'UNAVAILABLE',
    reasonCode: result.reason,
    limits: {
      maxDurationMinutes: MAX_DURATION,
      dayStart: formatMinutes(0),
      dayEnd: formatMinutes(DAY_END),
    },
  }
  if (result.conflict) {
    ctx.conflictingBooking = {
      start: formatMinutes(result.conflict.start),
      end: formatMinutes(result.conflict.end),
    }
  }
  return ctx
}
