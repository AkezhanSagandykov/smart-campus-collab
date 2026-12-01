// User-facing text for a checked request. The decision itself comes from checkAvailability();
// this module only turns that decision into a message, so it can be unit-tested without the UI.
import type { AvailabilityResult, ReasonCode } from './booking'
import type { ParsedRequest } from './validation'

export const MESSAGES: Record<ReasonCode, string> = {
  AVAILABLE: 'The room is free for this interval.',
  INVALID_INTERVAL: 'Use 0 ≤ start < end ≤ 1440 (whole minutes).',
  NOT_AFTER_NOW: 'The start must be after the current time.',
  TOO_LONG: 'Bookings can be at most 120 minutes.',
  ROOM_BLOCKED: 'This room is blocked.',
  OVERLAP: 'The interval overlaps an existing booking.',
}

export function describeResult(_request: ParsedRequest, result: AvailabilityResult): string {
  return MESSAGES[result.reason]
}
