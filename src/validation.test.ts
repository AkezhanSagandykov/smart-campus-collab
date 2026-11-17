import { describe, expect, it } from 'vitest'
import { parseRequest } from './validation'

const valid = { now: '480', start: '540', end: '600' }

describe('parseRequest (AC3)', () => {
  it('accepts valid whole-minute values (with surrounding spaces)', () => {
    expect(parseRequest({ now: ' 480 ', start: '540', end: '1440' })).toEqual({
      ok: true,
      value: { now: 480, start: 540, end: 1440 },
    })
  })

  it.each([
    ['empty', { ...valid, start: '' }, 'Start is required.'],
    ['whitespace only', { ...valid, end: '   ' }, 'End is required.'],
    ['empty current time', { ...valid, now: '' }, 'Current time is required.'],
  ])('rejects %s input', (_name, raw, error) => {
    expect(parseRequest(raw)).toEqual({ ok: false, error })
  })

  it.each(['9:00', 'abc', '-5', '1e3', '12.5', '0x1F', '５４０'])(
    'rejects malformed value %s',
    (value) => {
      const result = parseRequest({ ...valid, start: value })
      expect(result.ok).toBe(false)
    },
  )

  it('rejects overly long input', () => {
    expect(parseRequest({ ...valid, end: '00000600' })).toEqual({
      ok: false,
      error: 'End is too long (max 4 digits).',
    })
    expect(parseRequest({ ...valid, start: '5'.repeat(10_000) }).ok).toBe(false)
  })

  it('rejects values above 1440', () => {
    expect(parseRequest({ ...valid, end: '1441' })).toEqual({
      ok: false,
      error: 'End must be between 0 and 1440.',
    })
  })
})
