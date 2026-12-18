const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api")
  .replace(/\/$/, "");

export async function postRegistration(payload: {
  institutionName: string;
  institutionAcronym?: string;
  address: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  responsibleFirstName: string;
  responsibleLastName: string;
  position: string;
  website?: string;
  message?: string;
}) {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/registrations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return {
      ok: false as const,
      message: "Impossible de joindre l'API. Verifiez que le serveur est disponible.",
      issues: [],
    };
  }

  const body = await response.json().catch(() => null) as
    | { data?: unknown; error?: { message?: string; issues?: Array<{ field: string; message: string }> } }
    | null;

  if (!response.ok) {
    return {
      ok: false as const,
      message: body?.error?.message ?? "Impossible d'envoyer la demande.",
      issues: body?.error?.issues ?? [],
    };
  }

  return {
    ok: true as const,
    data: body?.data,
  };
}
