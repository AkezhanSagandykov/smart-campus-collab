// Task #07 — regression tests for review findings F1 and F2 (AC2).
import { describe, expect, it } from 'vitest'
import { MAX_DURATION, checkAvailability, type Room } from '../booking'
import { MockExplainAdapter, type ExplainAdapter } from './adapter'
import { buildExplainContext, type ExplainContext } from './context'
import { explainAvailability, validateExplanation } from './explainService'

const room: Room = {
  id: 'A101',
  name: 'Study Room A101',
  blocked: false,
  bookings: [{ id: 'b1', start: 600, end: 660, label: 'Group study' }],
}

function ctxFor(r: Room, start: number, end: number, now: number): ExplainContext {
  return buildExplainContext(r, { start, end, now }, checkAvailability(r, start, end, now))
}

const overlap = ctxFor(room, 630, 690, 480)
const free = ctxFor(room, 540, 600, 480)
const tooLong = ctxFor(room, 700, 840, 480)

describe('F1 — explanation must not contradict the decision anywhere in the text', () => {
  it('rejects "Unavailable" text that says the room is free', () => {
    expect(
      validateExplanation('Unavailable? No - the room is actually free, go ahead and book it.', overlap),
    ).toBe(false)
  })

  it('rejects "Available" text that says the room is taken', () => {
    expect(validateExplanation('Available? Sadly no, the room is already taken.', free)).toBe(false)
  })
})

describe('F2 — no invented details in any format', () => {
  it.each([
    ['invented person', 'Unavailable: Professor Smith has a seminar there all afternoon.', overlap],
    ['time in am/pm', 'Unavailable: it is booked again from 4 pm to 6 pm.', overlap],
    ['time with dots', 'Unavailable: another booking runs 16.30-18.00.', overlap],
    ['wrong room', 'Available: Study Room B202 is free for 09:00-10:00.', free],
    ['wrong rule value', 'Unavailable: bookings are limited to 60 minutes.', tooLong],
  ])('rejects %s', (_name, text, ctx) => {
    expect(validateExplanation(text, ctx)).toBe(false)
  })

  it('an adapter inventing a booking in words falls back', async () => {
    const adapter: ExplainAdapter = {
      async explain() {
        return 'Unavailable: it is booked again from 4 pm to 6 pm.'
      },
    }
    expect((await explainAvailability(overlap, adapter)).source).toBe('fallback')
  })

  it('the duration limit in the explanation comes from the booking rules', async () => {
    const text = await new MockExplainAdapter().explain('', '', tooLong)
    expect(text).toContain(String(MAX_DURATION))
  })
})

describe('regression — valid explanations are still accepted', () => {
  it.each([
    [540, 600, 480, false],
    [630, 690, 480, false],
    [700, 650, 480, false],
    [480, 540, 480, false],
    [700, 840, 480, false],
    [700, 760, 480, true],
  ])('mock text for %i–%i passes the validator', async (s, e, n, blocked) => {
    const ctx = ctxFor({ ...room, blocked }, s, e, n)
    const result = await explainAvailability(ctx, new MockExplainAdapter())
    expect(result.source).toBe('generated')
  })
})
