import type { Room } from './booking'

// One room with fictional bookings. No login, no database.
export const ROOM: Room = {
  id: 'A101',
  name: 'Study Room A101',
  blocked: false,
  bookings: [
    { id: 'b1', start: 600, end: 660, label: 'Group study' },
    { id: 'b2', start: 780, end: 900, label: 'Seminar prep' },
  ],
}
