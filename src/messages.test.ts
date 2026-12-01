// Regression tests for Issue #2 (feedback for a 121-minute request) plus the
// retests required in Practice #13 Task 4. Fictional data from src/data.ts only.
import { describe, expect, it } from 'vitest'
import { checkAvailability, type Room } from './booking'
import { ROOM } from './data'
import { describeResult } from './messages'

const NOW = 480 // 08:00
const ROOM_BEFORE = structuredClone(ROOM)

// Same path as the UI: decision from the booking rules, then the message for it.
function check(start: number, end: number, room: Room = ROOM) {
  const result = checkAvailability(room, start, end, NOW)
  return { result, message: describeResult({ now: NOW, start, end }, result) }
}

describe('duration boundaries (AC2, AC6)', () => {
  it('0 minutes is rejected as an invalid interval with the existing message', () => {
    const { result, message } = check(960, 960)
    expect(result).toEqual({ available: false, reason: 'INVALID_INTERVAL' })
    expect(message).toBe('Use 0 ≤ start < end ≤ 1440 (whole minutes).')
  })

  it('exactly 120 minutes is available', () => {
    const { result, message } = check(960, 1080)
    expect(result).toEqual({ available: true, reason: 'AVAILABLE' })
    expect(message).toBe('The room is free for this interval.')
  })

  it('121 minutes is rejected, and the message gives the limit, the requested length and the latest valid end', () => {
    const { result, message } = check(960, 1081)
    expect(result).toEqual({ available: false, reason: 'TOO_LONG' })
    expect(message).toBe(
      'Bookings can be at most 120 minutes, but this request is 121 minutes. ' +
        'Choose an end time no later than 18:00.',
    )
  })

  it('the 121-minute message also works where the request overlaps a booking (duration is checked first)', () => {
    const { result, message } = check(540, 661)
    expect(result.reason).toBe('TOO_LONG')
    expect(message).toContain('this request is 121 minutes.')
    expect(message).toContain('no later than 11:00')
  })
})

describe('retests: other decisions are unchanged (AC3, AC4, AC5)', () => {
  it('an overlapping interval is unavailable', () => {
    const { result, message } = check(630, 690)
    expect(result.reason).toBe('OVERLAP')
    expect(result.conflict).toEqual(ROOM.bookings[0])
    expect(message).toBe('The interval overlaps an existing booking.')
  })

  it('a blocked room is unavailable', () => {
    const { result, message } = check(960, 1020, { ...ROOM, blocked: true })
    expect(result.reason).toBe('ROOM_BLOCKED')
    expect(message).toBe('This room is blocked.')
  })

  it('adjacent intervals (touching a booking) are available', () => {
    expect(check(540, 600).result.available).toBe(true) // ends when 10:00 booking starts
    expect(check(660, 780).result.available).toBe(true) // between the two bookings, exactly 120 min
    expect(check(900, 960).result.available).toBe(true) // starts when 13:00–15:00 ends
  })

  it('existing bookings remain unchanged after all checks', () => {
    for (const [s, e] of [[960, 960], [960, 1080], [960, 1081], [540, 661], [630, 690], [540, 600]]) {
      const r = check(s, e)
      if (r.result.conflict) r.result.conflict.start = 0 // a caller changing the copy must not affect data
    }
    expect(ROOM).toEqual(ROOM_BEFORE)
  })
})
