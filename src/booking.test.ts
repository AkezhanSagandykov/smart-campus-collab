import { describe, expect, it } from 'vitest'
import { checkAvailability, type Room } from './booking'

const room: Room = {
  id: 'A101',
  name: 'Study Room A101',
  blocked: false,
  bookings: [{ id: 'b1', start: 600, end: 660, label: 'Group study' }],
}
const NOW = 480 // 08:00

describe('checkAvailability', () => {
  it('accepts a free future interval', () => {
    expect(checkAvailability(room, 540, 600, NOW)).toEqual({
      available: true,
      reason: 'AVAILABLE',
    })
  })

  it('rejects start >= end and out-of-range values', () => {
    expect(checkAvailability(room, 700, 700, NOW).reason).toBe('INVALID_INTERVAL')
    expect(checkAvailability(room, 700, 650, NOW).reason).toBe('INVALID_INTERVAL')
    expect(checkAvailability(room, -10, 30, -100).reason).toBe('INVALID_INTERVAL')
    expect(checkAvailability(room, 1400, 1441, NOW).reason).toBe('INVALID_INTERVAL')
    expect(checkAvailability(room, 700.5, 720, NOW).reason).toBe('INVALID_INTERVAL')
  })

  it('allows end = 1440', () => {
    expect(checkAvailability(room, 1380, 1440, NOW).available).toBe(true)
  })

  it('rejects a start equal to or before now', () => {
    expect(checkAvailability(room, 480, 540, NOW).reason).toBe('NOT_AFTER_NOW')
    expect(checkAvailability(room, 481, 540, NOW).available).toBe(true)
  })

  it('allows exactly 120 minutes and rejects 121', () => {
    expect(checkAvailability(room, 700, 820, NOW).available).toBe(true)
    expect(checkAvailability(room, 700, 821, NOW).reason).toBe('TOO_LONG')
  })

  it('rejects a blocked room', () => {
    expect(checkAvailability({ ...room, blocked: true }, 700, 760, NOW).reason).toBe(
      'ROOM_BLOCKED',
    )
  })

  it('rejects an overlap and reports the conflicting booking', () => {
    const result = checkAvailability(room, 630, 690, NOW)
    expect(result.reason).toBe('OVERLAP')
    expect(result.conflict).toEqual(room.bookings[0])
  })

  it('allows touching endpoints', () => {
    expect(checkAvailability(room, 540, 600, NOW).available).toBe(true)
    expect(checkAvailability(room, 660, 720, NOW).available).toBe(true)
  })

  it('does not modify the room or its bookings', () => {
    const snapshot = structuredClone(room)
    const result = checkAvailability(room, 630, 690, NOW)
    if (result.conflict) result.conflict.start = 0
    expect(room).toEqual(snapshot)
  })
})
