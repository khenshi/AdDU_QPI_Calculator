-- CreateTable
CREATE TABLE "SimulationScenario" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "baseProgressId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "settings" JSONB NOT NULL,
    "metadata" JSONB NOT NULL,
    "targetPlan" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SimulationScenario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulationProjection" (
    "id" TEXT NOT NULL,
    "scenarioId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "subjectCode" TEXT,
    "subjectName" TEXT,
    "grade" TEXT,
    "units" DOUBLE PRECISION,
    "yearLevel" INTEGER,
    "semester" INTEGER,
    "attemptGroup" TEXT,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SimulationProjection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulationPlan" (
    "id" TEXT NOT NULL,
    "scenarioId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "semester" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SimulationPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SimulationScenario_userId_idx" ON "SimulationScenario"("userId");

-- CreateIndex
CREATE INDEX "SimulationScenario_baseProgressId_idx" ON "SimulationScenario"("baseProgressId");

-- CreateIndex
CREATE INDEX "SimulationProjection_scenarioId_idx" ON "SimulationProjection"("scenarioId");

-- CreateIndex
CREATE INDEX "SimulationProjection_subjectId_idx" ON "SimulationProjection"("subjectId");

-- CreateIndex
CREATE INDEX "SimulationPlan_scenarioId_idx" ON "SimulationPlan"("scenarioId");

-- AddForeignKey
ALTER TABLE "SimulationScenario" ADD CONSTRAINT "SimulationScenario_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimulationProjection" ADD CONSTRAINT "SimulationProjection_scenarioId_fkey" FOREIGN KEY ("scenarioId") REFERENCES "SimulationScenario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimulationPlan" ADD CONSTRAINT "SimulationPlan_scenarioId_fkey" FOREIGN KEY ("scenarioId") REFERENCES "SimulationScenario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
