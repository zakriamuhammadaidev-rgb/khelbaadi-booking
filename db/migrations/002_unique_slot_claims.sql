CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_per_slot
  ON bookings (slot_id);
