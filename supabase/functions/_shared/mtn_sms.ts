// MTN SMS helper for Supabase Edge Functions (Deno)
// Implements OAuth2 Client Credentials flow and token caching in-memory for the function runtime.

interface TokenCache {
  accessToken: string | null;
  expiresAt: number; // epoch ms
}

const cache: TokenCache = { accessToken: null, expiresAt: 0 };

function now() { return Date.now(); }

async function fetchToken(): Promise<string> {
  const clientId = Deno.env.get("MTN_CLIENT_ID");
  const clientSecret = Deno.env.get("MTN_CLIENT_SECRET");
  const tokenUrl = Deno.env.get("MTN_TOKEN_URL") || "https://api.mtn.com/oauth2/token";
  if (!clientId || !clientSecret) throw new Error("Missing MTN client credentials in env");

  const body = new URLSearchParams();
  body.set("grant_type", "client_credentials");

  const resp = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
    },
    body: body.toString(),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`MTN token fetch failed: ${resp.status} ${txt}`);
  }
  const j = await resp.json();
  const token = j.access_token as string;
  const expiresIn = typeof j.expires_in === "number" ? j.expires_in : parseInt(j.expires_in || "3600", 10);
  cache.accessToken = token;
  cache.expiresAt = now() + (expiresIn - 30) * 1000; // refresh 30s early
  return token;
}

export async function getAccessToken(): Promise<string> {
  if (cache.accessToken && now() < cache.expiresAt) return cache.accessToken;
  return fetchToken();
}

export async function sendMtnSms(phone: string, message: string): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  try {
    const accessToken = await getAccessToken();
    const smsUrl = Deno.env.get("MTN_SMS_URL") || "https://api.mtn.com/sms/v1/messages";
    const body = JSON.stringify({ to: phone, message });
    const resp = await fetch(smsUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`,
      },
      body,
    });
    const text = await resp.text();
    if (!resp.ok) return { ok: false, error: `${resp.status} ${text}` };
    // Attempt to parse provider response id
    try { const j = JSON.parse(text); return { ok: true, providerId: j.messageId || j.id || undefined }; } catch { return { ok: true }; }
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
