// User-facing text for a checked request. The decision itself comes from checkAvailability();
// this module only turns that decision into a message, so it can be unit-tested without the UI.
import { MAX_DURATION, type AvailabilityResult, type ReasonCode } from './booking'
import { formatMinutes } from './time'
import type { ParsedRequest } from './validation'

export const MESSAGES: Record<ReasonCode, string> = {
  AVAILABLE: 'The room is free for this interval.',
  INVALID_INTERVAL: 'Use 0 ≤ start < end ≤ 1440 (whole minutes).',
  NOT_AFTER_NOW: 'The start must be after the current time.',
  TOO_LONG: `Bookings can be at most ${MAX_DURATION} minutes.`, // fallback; describeResult adds the details
  ROOM_BLOCKED: 'This room is blocked.',
  OVERLAP: 'The interval overlaps an existing booking.',
}

export function describeResult(request: ParsedRequest, result: AvailabilityResult): string {
  if (result.reason === 'TOO_LONG') {
    // Issue #1: say how long the request is and how to fix its length. The limit comes from booking.ts.
    // The interval itself is already shown next to the message, so it is not repeated here.
    // The suggested end only fixes the length; the shorter interval may still overlap a booking
    // (AI review TEST-1), so the user is asked to check again rather than told it is free.
    const { start, end } = request
    return (
      `Bookings can be at most ${MAX_DURATION} minutes, but this request is ${end - start} minutes. ` +
      `To stay within the limit, end no later than ${formatMinutes(start + MAX_DURATION)} and check again.`
    )
  }
  return MESSAGES[result.reason]
}
