import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { checkAvailability, type AvailabilityResult } from './booking'
import { ROOM } from './data'
import { formatMinutes } from './time'
import { parseRequest, type ParsedRequest } from './validation'
import { buildExplainContext } from './explain/context'
import { ADAPTER_MODES, createAdapter, type AdapterMode } from './explain/demoAdapters'
import { explainAvailability, type Explanation } from './explain/explainService'

const MESSAGES: Record<AvailabilityResult['reason'], string> = {
  AVAILABLE: 'The room is free for this interval.',
  INVALID_INTERVAL: 'Use 0 ≤ start < end ≤ 1440 (whole minutes).',
  NOT_AFTER_NOW: 'The start must be after the current time.',
  TOO_LONG: 'Bookings can be at most 120 minutes.',
  ROOM_BLOCKED: 'This room is blocked.',
  OVERLAP: 'The interval overlaps an existing booking.',
}

type Checked = { request: ParsedRequest; result: AvailabilityResult }

export default function App() {
  const [start, setStart] = useState('540')
  const [end, setEnd] = useState('600')
  const [now, setNow] = useState('480')
  const [blocked, setBlocked] = useState(false)
  const [checked, setChecked] = useState<Checked | null>(null)
  const [inputError, setInputError] = useState<string | null>(null)
  const [adapterMode, setAdapterMode] = useState<AdapterMode>('mock')
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explaining, setExplaining] = useState(false)
  const requestId = useRef(0)

  const room = { ...ROOM, blocked }

  // Any change makes the previous result and explanation stale.
  function resetOutput() {
    requestId.current += 1
    setChecked(null)
    setExplanation(null)
    setExplaining(false)
    setInputError(null)
  }

  function onField(setter: (v: string) => void) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value)
      resetOutput()
    }
  }

  function handleCheck(e: FormEvent) {
    e.preventDefault()
    resetOutput()
    const parsed = parseRequest({ start, end, now })
    if (!parsed.ok) {
      setInputError(parsed.error)
      return
    }
    const { value } = parsed
    setChecked({ request: value, result: checkAvailability(room, value.start, value.end, value.now) })
  }

  async function handleExplain() {
    if (!checked) return
    const id = ++requestId.current
    setExplaining(true)
    setExplanation(null)
    const ctx = buildExplainContext(room, checked.request, checked.result)
    const answer = await explainAvailability(ctx, createAdapter(adapterMode))
    if (id !== requestId.current) return // the inputs changed meanwhile
    setExplanation(answer)
    setExplaining(false)
  }

  return (
    <main className="page">
      <header>
        <h1>Smart Campus</h1>
        <p className="subtitle">Room Availability Checker · {room.name}</p>
      </header>

      <section className="card">
        <h2>Existing bookings (fictional)</h2>
        <ul className="bookings">
          {room.bookings.map((b) => (
            <li key={b.id}>
              <strong>
                {formatMinutes(b.start)}–{formatMinutes(b.end)}
              </strong>{' '}
              {b.label}
            </li>
          ))}
        </ul>
        <label className="toggle">
          <input
            type="checkbox"
            checked={blocked}
            onChange={(e) => {
              setBlocked(e.target.checked)
              resetOutput()
            }}
          />
          Room is blocked (demo)
        </label>
      </section>

      <form className="card" onSubmit={handleCheck} noValidate>
        <h2>Check an interval</h2>
        <p className="hint">Times are minutes after midnight (540 = 09:00, 1440 = 24:00).</p>
        <div className="fields">
          <label>
            Current time
            <input value={now} onChange={onField(setNow)} inputMode="numeric" />
          </label>
          <label>
            Start
            <input value={start} onChange={onField(setStart)} inputMode="numeric" />
          </label>
          <label>
            End
            <input value={end} onChange={onField(setEnd)} inputMode="numeric" />
          </label>
        </div>
        <button type="submit">Check availability</button>
      </form>

      {inputError && (
        <section className="card input-error" role="alert">
          <h2>Input rejected</h2>
          <p>{inputError}</p>
        </section>
      )}

      {checked && (
        <section className={`card status ${checked.result.available ? 'ok' : 'bad'}`}>
          <p className="tag tag-confirmed">✓ Confirmed by booking rules</p>
          <h2>{checked.result.available ? 'Available' : 'Unavailable'}</h2>
          <p>
            {formatMinutes(checked.request.start)}–{formatMinutes(checked.request.end)} ·{' '}
            {MESSAGES[checked.result.reason]}
          </p>
          <div className="explain-row">
            <button type="button" className="secondary" onClick={handleExplain} disabled={explaining}>
              {explaining ? 'Generating explanation…' : 'Explain availability'}
            </button>
          </div>
        </section>
      )}

      {explanation && (
        <section
          className={`card explanation ${explanation.source === 'fallback' ? 'fallback' : ''}`}
          aria-live="polite"
        >
          <p className="tag tag-ai">
            {explanation.source === 'generated'
              ? '✦ AI-generated explanation · not a booking confirmation'
              : 'Explanation unavailable · fallback message'}
          </p>
          <p className="explanation-text">{explanation.text}</p>
          {explanation.source === 'fallback' && <p className="hint">Reason: {explanation.reason}</p>}
        </section>
      )}

      <section className="card demo">
        <label>
          LLM adapter (testing only)
          <select
            value={adapterMode}
            onChange={(e) => {
              setAdapterMode(e.target.value as AdapterMode)
              setExplanation(null)
            }}
          >
            {ADAPTER_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">Simulates API failures to check the safe fallback (AC2, AC4).</p>
      </section>
    </main>
  )
}
