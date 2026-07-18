import "server-only";
import { writeFile, mkdir, readFile as readLocalFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// Due backend possibili per i documenti di verifica caricati dagli
// avvocati:
// - Supabase Storage (bucket privato), usato quando le variabili
//   NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY sono configurate
//   — necessario in produzione: Vercel non ha un filesystem persistente.
// - Filesystem locale (/uploads, fuori da /public, gitignored), usato in
//   sviluppo quando Supabase non è configurato, per non richiedere un
//   account Supabase solo per lavorare in locale.
// In entrambi i casi i file non sono mai raggiungibili da un URL diretto:
// passano sempre dalla route protetta in
// src/app/api/documents/[lawyerId]/route.ts, che applica il controllo di
// accesso (proprietario o admin) prima di restituirli.

const BUCKET = "lawyer-documents";
const UPLOAD_ROOT = path.join(process.cwd(), "uploads", "lawyer-documents");

function isSupabaseStorageConfigured() {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export async function saveLawyerDocument(lawyerId: string, file: File) {
  const extension = file.type === "application/pdf" ? "pdf" : (file.type.split("/")[1] ?? "bin");
  const filename = `${lawyerId}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseStorageConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(filename, buffer, { contentType: file.type, upsert: true });

    if (error) {
      throw new Error(`Caricamento su Supabase Storage non riuscito: ${error.message}`);
    }
  } else {
    await mkdir(UPLOAD_ROOT, { recursive: true });
    await writeFile(path.join(UPLOAD_ROOT, filename), buffer);
  }

  return { relativePath: filename, buffer, mimeType: file.type };
}

export async function readLawyerDocument(relativePath: string) {
  if (isSupabaseStorageConfigured()) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage.from(BUCKET).download(relativePath);
    if (error || !data) {
      throw new Error(`Lettura da Supabase Storage non riuscita: ${error?.message}`);
    }
    return Buffer.from(await data.arrayBuffer());
  }

  return readLocalFile(path.join(UPLOAD_ROOT, relativePath));
}
