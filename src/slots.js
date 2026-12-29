import { getPitch } from './venues.js';
import { priceFor } from './pricing.js';
import { daysBetween, istMs, istParts, isValidDate, weekdayOf } from './ist.js';

const SLOT_ID_RE = /^([A-Z]+-[A-Z]\d)-(\d{4}-\d{2}-\d{2})-(\d{2})$/;
const MIN_NOTICE_MS = 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 14;

const hh = (hour) => `${String(hour).padStart(2, '0')}:00`;

export function makeSlotId(pitchId, date, hour) {
  return `${pitchId}-${date}-${String(hour).padStart(2, '0')}`;
}

export function parseSlotId(slotId) {
  const m = SLOT_ID_RE.exec(String(slotId ?? ''));
  if (!m) return null;
  const pitch = getPitch(m[1]);
  if (!pitch) return null;
  return { slotId: m[0], pitch, date: m[2], hour: Number(m[3]) };
}

export function openHours(pitch, date) {
  if (!isValidDate(date)) return [];
  const { venue } = pitch;
  const day = weekdayOf(date);
  if (venue.closedDays.includes(day)) return [];
  const open = Number(venue.opens.slice(0, 2));
  let close = Number(venue.closes.slice(0, 2));
  if (venue.lateClose && Array.isArray(venue.lateClose.days) && venue.lateClose.days.includes(day)) {
    close = Math.max(close, Number(venue.lateClose.closes.slice(0, 2)));
  }
  const hours = [];
  for (let h = open; h < close; h++) hours.push(h);
  return hours;
}

export function slotExists(slot) {
  return openHours(slot.pitch, slot.date).includes(slot.hour);
}

export function slotStartMs(date, hour) {
  return istMs(date, hour);
}

export function isBookable(date, hour, now) {
  return slotStartMs(date, hour) - now >= MIN_NOTICE_MS && daysBetween(istParts(now).date, date) <= MAX_DAYS_AHEAD;
}

export async function gridFor(db, pitch, date, now) {
  const rows = db.prepare(
    `SELECT slot_id, status, expires_at FROM holds
     WHERE pitch_id = ? AND slot_id LIKE ? AND status IN ('active', 'confirmed')`,
  ).all(pitch.id, `${pitch.id}-${date}-%`);
  const state = new Map();
  for (const row of rows) {
    if (row.status === 'confirmed') {
      state.set(row.slot_id, 'booked');
    } else if (row.status === 'active' && row.expires_at > now && state.get(row.slot_id) !== 'booked') {
      state.set(row.slot_id, 'held');
    }
  }

  const slots = [];
  for (const hour of openHours(pitch, date)) {
    const slotId = makeSlotId(pitch.id, date, hour);
    const status = state.get(slotId) ?? (isBookable(date, hour, now) ? 'free' : 'closed');
    slots.push({ slotId, start: hh(hour), end: hh(hour + 1), pricePaise: await priceFor(pitch, date, hour), status });
  }
  return slots;
}