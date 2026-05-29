-- Add a stable key for catalog presets so app preset IDs can be matched exactly.

ALTER TABLE "CoursePreset"
ADD COLUMN IF NOT EXISTS "presetKey" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "CoursePreset_presetKey_key" ON "CoursePreset"("presetKey");
