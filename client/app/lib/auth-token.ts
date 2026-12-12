import crypto from "crypto";
import { getSecret, setSecret } from "./db";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
let cachedSecret: string | null = null;

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64urlDecode(input: string): Buffer {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

async function resolveSecret(): Promise<string> {
  if (cachedSecret) return cachedSecret;

  const fromEnv =
    process.env.AUTH_TOKEN_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET ||
    "";
  if (fromEnv && fromEnv.length >= 16) {
    cachedSecret = fromEnv;
    return cachedSecret;
  }

  try {
    const stored = await getSecret("auth_token_secret");
    if (stored && stored.length >= 16) {
      cachedSecret = stored;
      return cachedSecret;
    }
    const generated = crypto.randomBytes(48).toString("hex");
    await setSecret("auth_token_secret", generated);
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    // DB unavailable (e.g. during build) — fall back to a per-process secret
    if (!cachedSecret) {
      cachedSecret = crypto.randomBytes(48).toString("hex");
      console.warn("auth-token: using ephemeral secret (DB unavailable)");
    }
    return cachedSecret;
  }
}

export async function signAuthToken(user: {
  id: string;
  email: string;
  role: string;
}): Promise<string> {
  const secret = await resolveSecret();
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest();
  return `${header}.${payload}.${base64url(signature)}`;
}

export async function verifyAuthToken(
  token: string
): Promise<AuthTokenPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;

    const secret = await resolveSecret();
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${header}.${payload}`)
      .digest();
    const provided = base64urlDecode(signature);
    if (
      expected.length !== provided.length ||
      !crypto.timingSafeEqual(expected, provided)
    ) {
      return null;
    }

    const data = JSON.parse(base64urlDecode(payload).toString("utf8")) as AuthTokenPayload;
    if (!data.sub || !data.exp || data.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
