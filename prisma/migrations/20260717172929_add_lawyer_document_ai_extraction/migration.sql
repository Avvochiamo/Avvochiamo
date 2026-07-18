-- AlterTable
ALTER TABLE "lawyer_profiles" ADD COLUMN     "aiExtractedAlboNumber" TEXT,
ADD COLUMN     "aiExtractedAlboOrder" TEXT,
ADD COLUMN     "aiExtractedAt" TIMESTAMP(3),
ADD COLUMN     "aiExtractedFullName" TEXT,
ADD COLUMN     "aiExtractionNotes" TEXT,
ADD COLUMN     "verificationDocumentPath" TEXT;
