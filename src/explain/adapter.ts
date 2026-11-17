import type { ExplainContext } from './context'

// Port for any explanation generator. A real LLM adapter must run server-side
// (the API key never reaches the browser); the UI only ever sees validated text.
export interface ExplainAdapter {
  explain(systemInstruction: string, userMessage: string, ctx: ExplainContext): Promise<string>
}

// Task #03 — mock adapter: builds the explanation only from the structured data.
export class MockExplainAdapter implements ExplainAdapter {
  async explain(_system: string, _user: string, ctx: ExplainContext): Promise<string> {
    const { room, now, requested, conflictingBooking, limits } = ctx
    const slot = `${requested.start}–${requested.end}`
    switch (ctx.reasonCode) {
      case 'AVAILABLE':
        return `Available: ${room} is free for ${slot}, and the request follows all booking rules.`
      case 'INVALID_INTERVAL':
        return `Unavailable: ${slot} is not a valid interval. The start must be before the end, within ${limits.dayStart}–${limits.dayEnd}.`
      case 'NOT_AFTER_NOW':
        return `Unavailable: the start time ${requested.start} is not after the current time ${now}, so it cannot be booked.`
      case 'TOO_LONG':
        return `Unavailable: ${slot} is longer than the ${limits.maxDurationMinutes}-minute limit. Try a shorter slot.`
      case 'ROOM_BLOCKED':
        return `Unavailable: ${room} is blocked, so new bookings are not accepted right now.`
      case 'OVERLAP':
        return conflictingBooking
          ? `Unavailable: ${slot} overlaps an existing booking from ${conflictingBooking.start} to ${conflictingBooking.end}. Try another time slot.`
          : `Unavailable: ${slot} overlaps an existing booking. Try another time slot.`
    }
  }
}
