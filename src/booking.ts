// Deterministic booking rules — the single source of truth for availability.
// All times are integer minutes after midnight (0 = 00:00, 1440 = 24:00).

export type Booking = {
  id: string
  start: number
  end: number
  label: string
}

export type Room = {
  id: string
  name: string
  blocked: boolean
  bookings: Booking[]
}

export type ReasonCode =
  | 'AVAILABLE'
  | 'INVALID_INTERVAL'
  | 'NOT_AFTER_NOW'
  | 'TOO_LONG'
  | 'ROOM_BLOCKED'
  | 'OVERLAP'

export type AvailabilityResult = {
  available: boolean
  reason: ReasonCode
  conflict?: Booking
}

export const DAY_END = 1440
export const MAX_DURATION = 120

// Rules, checked in order:
// R1  0 <= start < end <= 1440 (integers)
// R2  start is strictly after the supplied current time
// R3  duration <= 120 minutes
// R4  the room is not blocked
// R5  no overlap with an existing booking (touching endpoints are allowed)
export function checkAvailability(
  room: Readonly<Room>,
  start: number,
  end: number,
  now: number,
): AvailabilityResult {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end > DAY_END ||
    start >= end
  ) {
    return { available: false, reason: 'INVALID_INTERVAL' }
  }
  if (start <= now) {
    return { available: false, reason: 'NOT_AFTER_NOW' }
  }
  if (end - start > MAX_DURATION) {
    return { available: false, reason: 'TOO_LONG' }
  }
  if (room.blocked) {
    return { available: false, reason: 'ROOM_BLOCKED' }
  }
  const conflict = room.bookings.find((b) => start < b.end && b.start < end)
  if (conflict) {
    return { available: false, reason: 'OVERLAP', conflict: { ...conflict } }
  }
  return { available: true, reason: 'AVAILABLE' }
}
