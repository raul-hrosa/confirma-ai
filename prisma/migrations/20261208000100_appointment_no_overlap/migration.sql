-- Guarantees two active appointments of the same professional never overlap, even under
-- concurrent inserts. Ranges are half-open, so back-to-back appointments are allowed.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_valid_range" CHECK ("startsAt" < "endsAt");

ALTER TABLE "Appointment"
  ADD CONSTRAINT "Appointment_no_overlap"
  EXCLUDE USING gist (
    "professionalId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  )
  WHERE ("status" IN ('SCHEDULED', 'CONFIRMED'));

ALTER TABLE "Block"
  ADD CONSTRAINT "Block_valid_range" CHECK ("startsAt" < "endsAt");

ALTER TABLE "Availability"
  ADD CONSTRAINT "Availability_valid_weekday" CHECK ("weekday" BETWEEN 1 AND 7),
  ADD CONSTRAINT "Availability_valid_times" CHECK ("startTime" < "endTime");

ALTER TABLE "Service"
  ADD CONSTRAINT "Service_positive_duration" CHECK ("durationMin" > 0);
