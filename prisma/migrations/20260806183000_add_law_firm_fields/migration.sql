-- AlterTable
ALTER TABLE "lawyer_profiles" ADD COLUMN     "partOfLawFirm" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lawFirmName" TEXT;
