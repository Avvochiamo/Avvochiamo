import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/dal";
import { readLawyerDocument } from "@/lib/documents/storage";

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lawyerId: string }> },
) {
  const session = await getSession();
  if (!session) {
    return new Response(null, { status: 401 });
  }

  const { lawyerId } = await params;
  const lawyer = await prisma.lawyerProfile.findUnique({ where: { id: lawyerId } });

  if (!lawyer || !lawyer.verificationDocumentPath) {
    return new Response(null, { status: 404 });
  }

  const isOwner = session.userId === lawyer.userId;
  if (!isOwner && session.role !== "ADMIN") {
    return new Response(null, { status: 403 });
  }

  const buffer = await readLawyerDocument(lawyer.verificationDocumentPath);
  const extension = lawyer.verificationDocumentPath.split(".").pop() ?? "";

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": CONTENT_TYPE_BY_EXT[extension] ?? "application/octet-stream",
      "Content-Disposition": "inline",
    },
  });
}
