[System.IO.File]::WriteAllText(
  (Join-Path (Get-Location) 'db\migrations\002_unique_slot_claims.sql'),
  "CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_per_slot`n  ON bookings (slot_id);`n",
  [System.Text.UTF8Encoding]::new($false)
)
Get-Content .\db\migrations\002_unique_slot_claims.sql