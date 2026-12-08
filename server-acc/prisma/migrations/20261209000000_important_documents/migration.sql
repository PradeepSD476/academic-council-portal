-- Important Documents section: curricula, calendars, holidays, timetables and application formats.
-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('CURRICULUM', 'ACADEMIC_CALENDAR', 'HOLIDAYS', 'TIMETABLE', 'FORMATS', 'OTHER');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'DOCUMENTS_ADMIN';

-- CreateTable
CREATE TABLE "ImportantDocument" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "DocumentCategory" NOT NULL,
    "filePath" TEXT,
    "externalUrl" TEXT,
    "program" "Program",
    "branches" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "admissionYear" INTEGER,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "uploadedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportantDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImportantDocument_category_idx" ON "ImportantDocument"("category");

-- AddForeignKey
ALTER TABLE "ImportantDocument" ADD CONSTRAINT "ImportantDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

