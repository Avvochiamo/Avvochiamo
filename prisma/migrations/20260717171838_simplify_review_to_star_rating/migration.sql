/*
  Warnings:

  - You are about to drop the column `clarityScore` on the `reviews` table. All the data in the column will be lost.
  - You are about to drop the column `punctualityScore` on the `reviews` table. All the data in the column will be lost.
  - You are about to drop the column `valueScore` on the `reviews` table. All the data in the column will be lost.
  - Added the required column `rating` to the `reviews` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "reviews" DROP COLUMN "clarityScore",
DROP COLUMN "punctualityScore",
DROP COLUMN "valueScore",
ADD COLUMN     "rating" INTEGER NOT NULL;
