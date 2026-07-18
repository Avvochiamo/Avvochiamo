import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Pre-lettura del documento caricato dall'avvocato (tesserino o visura
// ordinistica) a supporto della coda di verifica in /admin/verifiche.
// Estrae i dati dichiarati sul documento e li confronta con quanto
// inserito dall'avvocato nel form, per aiutare l'admin a individuare
// discrepanze più in fretta. Non decide mai da sola se un profilo è
// valido: l'attivazione resta sempre un click umano.

export interface AlboDocumentExtraction {
  fullName: string | null;
  alboNumber: string | null;
  alboOrder: string | null;
  notes: string;
}

const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function buildContentBlock(base64: string, mimeType: string): Anthropic.Messages.ContentBlockParam {
  if (mimeType === "application/pdf") {
    return {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: base64 },
    };
  }
  if (SUPPORTED_IMAGE_TYPES.has(mimeType)) {
    return {
      type: "image",
      source: {
        type: "base64",
        media_type: mimeType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
        data: base64,
      },
    };
  }
  throw new Error(`Formato file non supportato per l'estrazione AI: ${mimeType}`);
}

export async function extractAlboDataFromDocument(
  fileBuffer: Buffer,
  mimeType: string,
): Promise<AlboDocumentExtraction | null> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return null;
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const base64 = fileBuffer.toString("base64");

  try {
    const contentBlock = buildContentBlock(base64, mimeType);

    const message = await client.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            contentBlock,
            {
              type: "text",
              text: `Questo è un documento caricato da un avvocato come prova della propria iscrizione all'albo forense italiano (tesserino professionale o visura del Consiglio dell'Ordine).

Estrai SOLO i dati letti direttamente dal documento, senza inventare nulla. Se un dato non è leggibile o non presente, usa null.

Rispondi ESCLUSIVAMENTE con un oggetto JSON con questa forma esatta, senza testo aggiuntivo prima o dopo:
{
  "fullName": string | null,
  "alboNumber": string | null,
  "alboOrder": string | null,
  "notes": string
}

"notes" deve contenere eventuali dubbi (es. immagine poco leggibile, documento che non sembra un tesserino/visura, dati incoerenti tra loro).`,
            },
          ],
        },
      ],
    });

    const textBlock = message.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return { fullName: null, alboNumber: null, alboOrder: null, notes: "Nessuna risposta testuale dal modello." };
    }

    const parsed = JSON.parse(textBlock.text.trim());
    return {
      fullName: parsed.fullName ?? null,
      alboNumber: parsed.alboNumber ?? null,
      alboOrder: parsed.alboOrder ?? null,
      notes: parsed.notes ?? "",
    };
  } catch (error) {
    return {
      fullName: null,
      alboNumber: null,
      alboOrder: null,
      notes: `Estrazione automatica non riuscita: ${error instanceof Error ? error.message : "errore sconosciuto"}. Verifica il documento manualmente.`,
    };
  }
}
