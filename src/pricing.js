import { readFile } from 'node:fs/promises';
import { weekdayOf } from './ist.js';

const BASE_PAISE = {
  box_cricket: { offPeak: 80000, peak: 140000, late: 100000 },
  football_5: { offPeak: 100000, peak: 160000, late: 100000 },
};

const SPECIAL_DATES_FILE = new URL('../data/special-dates.json', import.meta.url);

async function loadSpecialDates() {
  return JSON.parse(await readFile(SPECIAL_DATES_FILE, 'utf8'));
}

export async function priceFor(pitch, date, hour) {
  const table = BASE_PAISE[pitch.sport];
  let price = table.offPeak;
  if (hour >= 17) price = table.peak;
  if (hour >= 23) price = table.late;

  const special = await loadSpecialDates();
  const weekday = weekdayOf(date);
  const isWeekend = weekday === 'Sat' || weekday === 'Sun';
  const isSpecial = special.dates.some((entry) =>
    typeof entry === 'string' ? entry === date : entry.date === date,
  );
  if (isWeekend || isSpecial) {
    price += special.surchargePaise;
  }
  return price;
}