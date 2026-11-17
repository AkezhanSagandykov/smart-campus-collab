import { describe, expect, it } from 'vitest'
import { checkAvailability, type Room } from '../booking'
import { MockExplainAdapter } from './adapter'
import { buildExplainContext, type ExplainContext } from './context'
import {
  ContradictingAdapter,
  ErrorAdapter,
  InventingAdapter,
  SlowAdapter,
} from './demoAdapters'
import { FALLBACK_TEXT, explainAvailability, validateExplanation } from './explainService'
import { SYSTEM_INSTRUCTION, buildUserMessage } from './prompt'

const room: Room = {
  id: 'A101',
  name: 'Study Room A101',
  blocked: false,
  bookings: [{ id: 'b1', start: 600, end: 660, label: 'Group study' }],
}

// One scenario per reason code: [room, start, end, now]
const scenarios: [string, Room, number, number, number][] = [
  ['AVAILABLE', room, 540, 600, 480],
  ['INVALID_INTERVAL', room, 700, 650, 480],
  ['NOT_AFTER_NOW', room, 480, 540, 480],
  ['TOO_LONG', room, 700, 840, 480],
  ['ROOM_BLOCKED', { ...room, blocked: true }, 700, 760, 480],
  ['OVERLAP', room, 630, 690, 480],
]

function contextFor(r: Room, start: number, end: number, now: number): ExplainContext {
  return buildExplainContext(r, { start, end, now }, checkAvailability(r, start, end, now))
}

describe('structured context (Task #04)', () => {
  it('contains only the minimal facts and the deterministic result', () => {
    const ctx = contextFor(room, 630, 690, 480)
    expect(ctx).toEqual({
      room: 'Study Room A101',
      now: '08:00',
      requested: { start: '10:30', end: '11:30' },
      decision: 'UNAVAILABLE',
      reasonCode: 'OVERLAP',
      conflictingBooking: { start: '10:00', end: '11:00' },
      limits: { maxDurationMinutes: 120, dayStart: '00:00', dayEnd: '24:00' },
    })
    expect(buildUserMessage(ctx)).not.toContain('Group study')
  })

  it('system instruction limits the model to supplied facts', () => {
    expect(SYSTEM_INSTRUCTION).toMatch(/ONLY the facts/)
    expect(SYSTEM_INSTRUCTION).toMatch(/never decide/)
  })
})

describe('mock adapter + service (AC2)', () => {
  it.each(scenarios)('explanation agrees with the decision for %s', async (code, r, s, e, n) => {
    const ctx = contextFor(r, s, e, n)
    expect(ctx.reasonCode).toBe(code)
    const result = await explainAvailability(ctx, new MockExplainAdapter())
    expect(result.source).toBe('generated')
    const expectedWord = ctx.decision === 'AVAILABLE' ? /^Available/ : /^Unavailable/
    expect(result.text).toMatch(expectedWord)
  })

  it('does not change the room or bookings', async () => {
    const snapshot = structuredClone(room)
    await explainAvailability(contextFor(room, 630, 690, 480), new MockExplainAdapter())
    expect(room).toEqual(snapshot)
  })
})

describe('output validation (AC2)', () => {
  const ctx = contextFor(room, 630, 690, 480)

  it('rejects a contradicting explanation', async () => {
    const result = await explainAvailability(ctx, new ContradictingAdapter())
    expect(result).toEqual({ source: 'fallback', text: FALLBACK_TEXT, reason: 'REJECTED_OUTPUT' })
    const free = contextFor(room, 540, 600, 480)
    expect((await explainAvailability(free, new ContradictingAdapter())).source).toBe('fallback')
  })

  it('rejects invented booking details (times not in the context)', async () => {
    const result = await explainAvailability(ctx, new InventingAdapter())
    expect(result.source).toBe('fallback')
  })

  it('rejects empty and too long text', () => {
    expect(validateExplanation('   ', ctx)).toBe(false)
    expect(validateExplanation(`Unavailable: ${'x'.repeat(400)}`, ctx)).toBe(false)
  })

  it('rejects "available" text that also says unavailable', () => {
    const free = contextFor(room, 540, 600, 480)
    expect(validateExplanation('Available, but actually not available.', free)).toBe(false)
  })
})

describe('safe fallback (AC4)', () => {
  const ctx = contextFor(room, 540, 600, 480)

  it('missing API key -> fallback', async () => {
    expect(await explainAvailability(ctx, null)).toEqual({
      source: 'fallback',
      text: FALLBACK_TEXT,
      reason: 'NO_KEY',
    })
  })

  it('API error -> fallback', async () => {
    const result = await explainAvailability(ctx, new ErrorAdapter())
    expect(result).toMatchObject({ source: 'fallback', reason: 'ERROR' })
  })

  it('timeout -> fallback', async () => {
    const result = await explainAvailability(ctx, new SlowAdapter(200), 20)
    expect(result).toMatchObject({ source: 'fallback', reason: 'TIMEOUT' })
  })
})
