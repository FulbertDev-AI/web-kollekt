const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api")
  .replace(/\/$/, "");

export type AuthContext = {
  userId: string;
  institutionId: string | null;
  platformRole: "SUPER_ADMIN" | "SUPPORT" | null;
  roleCodes: string[];
  firstName?: string;
  lastName?: string;
  email?: string;
};

export async function login(email: string, password: string) {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return {
      ok: false as const,
      message: "Impossible de joindre l'API. Verifiez que le serveur est disponible.",
    };
  }

  const body = await response.json().catch(() => null) as
    | { data?: { redirectTo: string }; error?: { message?: string } }
    | null;

  if (!response.ok) {
    return {
      ok: false as const,
      message: body?.error?.message ?? "Connexion impossible.",
    };
  }

  return {
    ok: true as const,
    redirectTo: body?.data?.redirectTo ?? "/connexion",
  };
}

export async function getAuthContext(): Promise<AuthContext | null> {
  try {
    const response = await fetch(`${apiBaseUrl}/auth/me`, {
      credentials: "include",
    });
    if (response.ok) {
      const body = await response.json().catch(() => null) as
        | { data?: AuthContext }
        | null;
      if (body?.data) {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem("kollekt_auth_context", JSON.stringify(body.data));
        }
        return body.data;
      }
    }
  } catch {
    // Le contexte cache ci-dessous permet uniquement une preparation hors ligne.
  }

  if (typeof sessionStorage !== "undefined") {
    try {
      const cached = sessionStorage.getItem("kollekt_auth_context");
      if (cached) return JSON.parse(cached) as AuthContext;
    } catch {
      return null;
    }
  }

  return null;
}

export async function logout(): Promise<void> {
  await fetch(`${apiBaseUrl}/auth/logout`, {
    method: "POST",
    credentials: "include",
  }).catch(() => undefined);
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.removeItem("kollekt_auth_context");
  }
}
