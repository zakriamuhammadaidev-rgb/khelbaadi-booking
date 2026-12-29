@'
CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_per_slot
  ON bookings (slot_id);
'@ | Set-Content -Path .\db\migrations\002_unique_slot_claims.sql -Encoding utf8