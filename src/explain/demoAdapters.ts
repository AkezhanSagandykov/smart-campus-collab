import { MockExplainAdapter, type ExplainAdapter } from './adapter'
import type { ExplainContext } from './context'

// Faulty adapters used to demonstrate and test AC2/AC4 failure behaviour.

export class SlowAdapter implements ExplainAdapter {
  private readonly delayMs: number
  constructor(delayMs = 10_000) {
    this.delayMs = delayMs
  }
  explain(): Promise<string> {
    return new Promise((resolve) => setTimeout(() => resolve('Available: too late.'), this.delayMs))
  }
}

export class ErrorAdapter implements ExplainAdapter {
  async explain(): Promise<string> {
    throw new Error('LLM API error 500')
  }
}

// Says the opposite of the deterministic decision.
export class ContradictingAdapter implements ExplainAdapter {
  async explain(_s: string, _u: string, ctx: ExplainContext): Promise<string> {
    return ctx.decision === 'AVAILABLE'
      ? 'Unavailable: someone has already booked this room.'
      : 'Available: the room is free, go ahead!'
  }
}

// Invents a booking that is not in the context.
export class InventingAdapter implements ExplainAdapter {
  async explain(s: string, u: string, ctx: ExplainContext): Promise<string> {
    const base = await new MockExplainAdapter().explain(s, u, ctx)
    return `${base} Professor Smith also has it booked from 16:30 to 18:00.`
  }
}

export type AdapterMode = 'mock' | 'slow' | 'error' | 'no-key' | 'contradicting' | 'inventing'

export const ADAPTER_MODES: { value: AdapterMode; label: string }[] = [
  { value: 'mock', label: 'Mock LLM (normal)' },
  { value: 'slow', label: 'Timeout (slow API)' },
  { value: 'error', label: 'API error' },
  { value: 'no-key', label: 'No API key' },
  { value: 'contradicting', label: 'Contradicting output' },
  { value: 'inventing', label: 'Invented booking details' },
]

export function createAdapter(mode: AdapterMode): ExplainAdapter | null {
  switch (mode) {
    case 'mock':
      return new MockExplainAdapter()
    case 'slow':
      return new SlowAdapter()
    case 'error':
      return new ErrorAdapter()
    case 'no-key':
      return null
    case 'contradicting':
      return new ContradictingAdapter()
    case 'inventing':
      return new InventingAdapter()
  }
}
