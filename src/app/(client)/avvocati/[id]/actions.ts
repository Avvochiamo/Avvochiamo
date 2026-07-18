"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";

export async function bookSlot(lawyerId: string, formData: FormData) {
  const session = await requireSession("CLIENT");
  const availabilityId = String(formData.get("availabilityId") ?? "");

  if (!availabilityId) {
    throw new Error("Seleziona uno slot.");
  }

  const availability = await prisma.availability.findUnique({
    where: { id: availabilityId },
  });

  if (!availability || availability.lawyerId !== lawyerId || availability.isBooked) {
    throw new Error("Slot non più disponibile.");
  }

  const booking = await prisma.$transaction(async (tx) => {
    await tx.availability.update({
      where: { id: availabilityId },
      data: { isBooked: true },
    });

    return tx.booking.create({
      data: {
        clientId: session.userId,
        lawyerId,
        availabilityId,
        scheduledAt: availability.startAt,
        status: "PENDING_PAYMENT",
      },
    });
  });

  redirect(`/prenotazioni/${booking.id}`);
}
