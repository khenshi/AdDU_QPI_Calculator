-- Create the curriculum catalog tables required by progress subject normalization.

CREATE TABLE IF NOT EXISTS "CoursePreset" (
  "id" TEXT NOT NULL,
  "programName" TEXT NOT NULL,
  "yearVersion" TEXT NOT NULL,

  CONSTRAINT "CoursePreset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Subject" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "units" DOUBLE PRECISION NOT NULL,

  CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Subject_code_key" ON "Subject"("code");

CREATE TABLE IF NOT EXISTS "SubjectPreset" (
  "id" TEXT NOT NULL,
  "coursePresetId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "yearLevel" INTEGER NOT NULL,
  "semester" INTEGER NOT NULL,

  CONSTRAINT "SubjectPreset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SubjectPreset_coursePresetId_idx" ON "SubjectPreset"("coursePresetId");
CREATE INDEX IF NOT EXISTS "SubjectPreset_subjectId_idx" ON "SubjectPreset"("subjectId");

DO $$
BEGIN
  ALTER TABLE "SubjectPreset"
  ADD CONSTRAINT "SubjectPreset_coursePresetId_fkey"
  FOREIGN KEY ("coursePresetId") REFERENCES "CoursePreset"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "SubjectPreset"
  ADD CONSTRAINT "SubjectPreset_subjectId_fkey"
  FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
