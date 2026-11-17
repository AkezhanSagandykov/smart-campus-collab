// AC3: reject empty, malformed or overly long input BEFORE the checker runs.
// Range/order rules (start < end, <= 120 min, ...) stay in checkAvailability.

export type RawRequest = { start: string; end: string; now: string }
export type ParsedRequest = { start: number; end: number; now: number }

export type ParseResult =
  | { ok: true; value: ParsedRequest }
  | { ok: false; error: string }

export const MAX_FIELD_LENGTH = 4 // "1440" is the longest valid value

const FIELD_NAMES: Record<keyof RawRequest, string> = {
  now: 'Current time',
  start: 'Start',
  end: 'End',
}

function parseField(name: keyof RawRequest, raw: string): number | string {
  const label = FIELD_NAMES[name]
  const value = raw.trim()
  if (value === '') return `${label} is required.`
  if (value.length > MAX_FIELD_LENGTH) return `${label} is too long (max ${MAX_FIELD_LENGTH} digits).`
  if (!/^\d+$/.test(value)) return `${label} must be a whole number of minutes (e.g. 540).`
  const minutes = Number(value)
  if (minutes > 1440) return `${label} must be between 0 and 1440.`
  return minutes
}

export function parseRequest(raw: RawRequest): ParseResult {
  const order: (keyof RawRequest)[] = ['now', 'start', 'end']
  const value: Partial<ParsedRequest> = {}
  for (const name of order) {
    const parsed = parseField(name, raw[name])
    if (typeof parsed === 'string') return { ok: false, error: parsed }
    value[name] = parsed
  }
  return { ok: true, value: value as ParsedRequest }
}
