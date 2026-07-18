const DAILY_API_URL = "https://api.daily.co/v1";

function dailyHeaders() {
  if (!process.env.DAILY_API_KEY) {
    throw new Error("DAILY_API_KEY non impostata");
  }
  return {
    Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
    "Content-Type": "application/json",
  };
}

export async function createConsultationRoom(bookingId: string, expiresAt: Date) {
  const res = await fetch(`${DAILY_API_URL}/rooms`, {
    method: "POST",
    headers: dailyHeaders(),
    body: JSON.stringify({
      name: `consulenza-${bookingId}`,
      privacy: "private",
      properties: {
        exp: Math.floor(expiresAt.getTime() / 1000),
        enable_recording: undefined, // registrazione disattivata di default
        max_participants: 2,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Errore creazione stanza Daily.co: ${res.status}`);
  }

  return res.json() as Promise<{ id: string; name: string; url: string }>;
}
