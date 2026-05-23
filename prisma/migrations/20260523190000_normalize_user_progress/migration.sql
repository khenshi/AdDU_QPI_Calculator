-- Normalize saved progress into relational rows while keeping legacy JSON readable.

ALTER TABLE "UserProgress"
ADD COLUMN IF NOT EXISTS "programName" TEXT NOT NULL DEFAULT '';

ALTER TABLE "UserProgress"
ALTER COLUMN "data" DROP NOT NULL;

CREATE TABLE IF NOT EXISTS "UserProgressSubject" (
  "id" TEXT NOT NULL,
  "progressId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "orderIndex" INTEGER NOT NULL,
  "yearLevel" INTEGER NOT NULL,
  "semester" INTEGER NOT NULL,
  "code" TEXT,
  "name" TEXT NOT NULL,
  "units" DOUBLE PRECISION NOT NULL,
  "grade" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "UserProgressSubject_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  ALTER TABLE "UserProgressSubject"
  ADD CONSTRAINT "UserProgressSubject_progressId_fkey"
  FOREIGN KEY ("progressId") REFERENCES "UserProgress"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "UserProgressSubject_progressId_idx" ON "UserProgressSubject"("progressId");
CREATE INDEX IF NOT EXISTS "UserProgressSubject_subjectId_idx" ON "UserProgressSubject"("subjectId");
CREATE INDEX IF NOT EXISTS "UserProgressSubject_progressId_orderIndex_idx" ON "UserProgressSubject"("progressId", "orderIndex");

UPDATE "UserProgress"
SET "programName" = COALESCE(NULLIF("programName", ''), COALESCE(("data"::jsonb ->> 'programName'), ''))
WHERE "data" IS NOT NULL;

INSERT INTO "UserProgressSubject" (
  "id",
  "progressId",
  "subjectId",
  "orderIndex",
  "yearLevel",
  "semester",
  "code",
  "name",
  "units",
  "grade",
  "createdAt",
  "updatedAt"
)
SELECT
  CONCAT(up."id", '-', subject_row.ordinality::text) AS "id",
  up."id" AS "progressId",
  COALESCE(subject_row.item ->> 'id', CONCAT(up."id", '-', subject_row.ordinality::text)) AS "subjectId",
  subject_row.ordinality - 1 AS "orderIndex",
  COALESCE((subject_row.item ->> 'yearLevel')::integer, 1) AS "yearLevel",
  COALESCE((subject_row.item ->> 'semester')::integer, 1) AS "semester",
  NULLIF(subject_row.item ->> 'code', '') AS "code",
  COALESCE(subject_row.item ->> 'name', 'Subject') AS "name",
  COALESCE((subject_row.item ->> 'units')::double precision, 0) AS "units",
  COALESCE(subject_row.item ->> 'grade', '') AS "grade",
  CURRENT_TIMESTAMP AS "createdAt",
  CURRENT_TIMESTAMP AS "updatedAt"
FROM "UserProgress" up
CROSS JOIN LATERAL jsonb_array_elements(COALESCE((up."data"::jsonb -> 'subjects'), '[]'::jsonb)) WITH ORDINALITY AS subject_row(item, ordinality)
WHERE up."data" IS NOT NULL
  AND jsonb_typeof(up."data"::jsonb -> 'subjects') = 'array';