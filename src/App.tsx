import { useState, type FormEvent } from 'react'
import { checkAvailability, type AvailabilityResult } from './booking'
import { ROOM } from './data'
import { formatMinutes } from './time'

const MESSAGES: Record<AvailabilityResult['reason'], string> = {
  AVAILABLE: 'The room is free for this interval.',
  INVALID_INTERVAL: 'Use 0 ≤ start < end ≤ 1440 (whole minutes).',
  NOT_AFTER_NOW: 'The start must be after the current time.',
  TOO_LONG: 'Bookings can be at most 120 minutes.',
  ROOM_BLOCKED: 'This room is blocked.',
  OVERLAP: 'The interval overlaps an existing booking.',
}

export default function App() {
  const [start, setStart] = useState('540')
  const [end, setEnd] = useState('600')
  const [now, setNow] = useState('480')
  const [blocked, setBlocked] = useState(false)
  const [result, setResult] = useState<AvailabilityResult | null>(null)

  const room = { ...ROOM, blocked }

  function handleCheck(e: FormEvent) {
    e.preventDefault()
    setResult(checkAvailability(room, Number(start), Number(end), Number(now)))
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
            onChange={(e) => setBlocked(e.target.checked)}
          />
          Room is blocked (demo)
        </label>
      </section>

      <form className="card" onSubmit={handleCheck}>
        <h2>Check an interval</h2>
        <p className="hint">Times are minutes after midnight (540 = 09:00, 1440 = 24:00).</p>
        <div className="fields">
          <label>
            Current time
            <input value={now} onChange={(e) => setNow(e.target.value)} inputMode="numeric" />
          </label>
          <label>
            Start
            <input value={start} onChange={(e) => setStart(e.target.value)} inputMode="numeric" />
          </label>
          <label>
            End
            <input value={end} onChange={(e) => setEnd(e.target.value)} inputMode="numeric" />
          </label>
        </div>
        <button type="submit">Check availability</button>
      </form>

      {result && (
        <section className={`card status ${result.available ? 'ok' : 'bad'}`}>
          <h2>{result.available ? 'Available' : 'Unavailable'}</h2>
          <p>{MESSAGES[result.reason]}</p>
        </section>
      )}
    </main>
  )
}
