# Bug log

Write one row per bug you fixed. A "bug" is one root cause; one complaint can point to two bugs,
and two complaints can point to the same bug.

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C? | | | | `test/...test.js`: "test name" |
| 2 | | | | | |

## The migration I added

File name, what it creates, and why a check in JavaScript alone could not stop double bookings.

## Replay results

- Self-check day 2026-11-28: paste the last line printed by `npm run replay -- data/replay-2026-11-28.jsonl`.
- Proof day 2026-12-05: paste the `fingerprint` line.

## One thing I learned

Two or three sentences.
C1, C8: Missing DB uniqueness constraint + race/no expiry check in createHold; confirmHold missing expiry check, idempotency, and transaction.

C2: openHours in src/slots.js ignored venue.lateClose.

C3: priceFor in src/pricing.js used hour > 17 instead of hour >= 17.

C4: priceFor in src/pricing.js used new Date(date).getDay() and special.dates.includes(date) instead of weekdayOf(date) and matching entry.date.

C5: normalisePhone in src/phone.js rejected hyphens, +91, 91..., and 0....

C6, C7: gridFor and createHold ignored expires_at > now.

C9: formatRupees in public/format.js did not divide by 100 or use en-IN grouping.

C10: slotStartMs in src/slots.js used local new Date(...) instead of istMs(date, hour).
