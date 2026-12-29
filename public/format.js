
export function formatRupees(paise) {
  const hasPaise = paise % 100 !== 0;
  const amount = paise / 100;
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  });
  return `₹${formatted}`;
}

/** '18:00' -> '6 pm', '06:00' -> '6 am', '12:00' -> '12 noon', '24:00' -> 'midnight' */
export function formatHour(hhmm) {
  const h = Number(String(hhmm).slice(0, 2));
  if (h === 0 || h === 24) return 'midnight';
  if (h === 12) return '12 noon';
  return h < 12 ? `${h} am` : `${h - 12} pm`;
}