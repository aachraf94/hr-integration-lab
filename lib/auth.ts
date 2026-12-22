import { SignJWT, jwtVerify } from "jose";

// Identifiants de démonstration, volontairement publics (affichés sur la plateforme).
export const DEMO = {
  username: "demo",
  password: "demo2026",
  apiKey: "hrlab_demo_key_2026",
  clientId: "hr-integration-client",
  clientSecret: "hr-integration-secret",
  scope: "employees.read",
};

const ISSUER = "hr-integration-lab";
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || "dev-only-jwt-secret-hr-integration-lab");

export type Grant = "password" | "client_credentials";

export async function issueToken(subject: string, grant: Grant, scope = DEMO.scope) {
  return new SignJWT({ grant, scope })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret());
}

export type AuthResult =
  | { ok: true; method: string; subject: string; detail: string }
  | { ok: false; error: string };

export async function authenticate(headers: Headers): Promise<AuthResult> {
  const apiKey = headers.get("x-api-key");
  if (apiKey !== null) {
    return apiKey === DEMO.apiKey
      ? { ok: true, method: "Clé d'API", subject: "application-demo", detail: "En-tête X-API-Key reconnu" }
      : { ok: false, error: "Clé d'API invalide" };
  }

  const authz = headers.get("authorization");
  if (!authz) return { ok: false, error: "Aucune information d'authentification (en-tête Authorization ou X-API-Key)" };

  const [scheme, value = ""] = authz.split(" ");
  if (scheme.toLowerCase() === "basic") {
    let decoded = "";
    try {
      decoded = Buffer.from(value, "base64").toString("utf8");
    } catch {
      return { ok: false, error: "En-tête Basic mal formé" };
    }
    const i = decoded.indexOf(":");
    const user = decoded.slice(0, i);
    const pass = decoded.slice(i + 1);
    return user === DEMO.username && pass === DEMO.password
      ? { ok: true, method: "Basic", subject: user, detail: `Identifiants décodés depuis le base64 : ${user}:********` }
      : { ok: false, error: "Identifiant ou mot de passe incorrect" };
  }

  if (scheme.toLowerCase() === "bearer") {
    try {
      const { payload } = await jwtVerify(value, secret(), { issuer: ISSUER });
      const grant = payload.grant as Grant;
      return {
        ok: true,
        method: grant === "client_credentials" ? "OAuth 2.0 (client credentials)" : "Bearer JWT",
        subject: String(payload.sub),
        detail: `Jeton signé HS256 valide, expire le ${new Date((payload.exp ?? 0) * 1000).toISOString()}, scope « ${payload.scope} »`,
      };
    } catch (e) {
      const msg = e instanceof Error && e.name === "JWTExpired" ? "Jeton expiré" : "Jeton invalide (signature ou format)";
      return { ok: false, error: msg };
    }
  }

  return { ok: false, error: `Schéma d'authentification non supporté : ${scheme}` };
}
