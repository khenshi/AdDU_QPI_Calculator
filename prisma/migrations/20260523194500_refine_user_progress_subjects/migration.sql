-- Refine saved progress subjects so preset-linked rows reference SubjectPreset and only store overrides.

ALTER TABLE "UserProgressSubject"
ADD COLUMN IF NOT EXISTS "subjectPresetId" TEXT;

ALTER TABLE "UserProgressSubject"
ALTER COLUMN "code" DROP NOT NULL,
ALTER COLUMN "name" DROP NOT NULL,
ALTER COLUMN "units" DROP NOT NULL,
ALTER COLUMN "yearLevel" DROP NOT NULL,
ALTER COLUMN "semester" DROP NOT NULL;

CREATE INDEX IF NOT EXISTS "UserProgressSubject_subjectPresetId_idx" ON "UserProgressSubject"("subjectPresetId");

DO $$
BEGIN
  ALTER TABLE "UserProgressSubject"
  ADD CONSTRAINT "UserProgressSubject_subjectPresetId_fkey"
  FOREIGN KEY ("subjectPresetId") REFERENCES "SubjectPreset"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Best-effort backfill of preset-linked rows using the saved program name and subject code/year/semester.
UPDATE "UserProgressSubject" ups
SET "subjectPresetId" = sp.id
FROM "UserProgress" up
JOIN "CoursePreset" cp
  ON cp."programName" = up."programName"
JOIN "SubjectPreset" sp
  ON sp."coursePresetId" = cp.id
JOIN "Subject" s
  ON s.id = sp."subjectId"
WHERE ups."progressId" = up.id
  AND ups."subjectPresetId" IS NULL
  AND COALESCE(ups."code", '') = s."code"
  AND COALESCE(ups."yearLevel", sp."yearLevel") = sp."yearLevel"
  AND COALESCE(ups."semester", sp."semester") = sp."semester";

-- Drop duplicated values when they match the linked preset row; keep only real overrides.
UPDATE "UserProgressSubject" ups
SET
  "code" = NULL,
  "name" = NULL,
  "units" = NULL,
  "yearLevel" = NULL,
  "semester" = NULL
FROM "SubjectPreset" sp
JOIN "Subject" s ON s.id = sp."subjectId"
WHERE ups."subjectPresetId" = sp.id
  AND COALESCE(ups."code", s."code") = s."code"
  AND COALESCE(ups."name", s."name") = s."name"
  AND COALESCE(ups."units", s."units") = s."units"
  AND COALESCE(ups."yearLevel", sp."yearLevel") = sp."yearLevel"
  AND COALESCE(ups."semester", sp."semester") = sp."semester";

-- The legacy row id is no longer needed as a data column.
ALTER TABLE "UserProgressSubject"
DROP COLUMN IF EXISTS "subjectId";
