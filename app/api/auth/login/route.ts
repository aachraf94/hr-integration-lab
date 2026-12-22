import { json } from "@/lib/http";
import { DEMO, issueToken } from "@/lib/auth";

// POST /api/auth/login  { "username": "demo", "password": "demo2026" }  ->  jeton JWT
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { username?: string; password?: string } | null;
  if (!body?.username || !body?.password) {
    return json({ error: "invalid_request", message: "username et password sont obligatoires" }, 400);
  }
  if (body.username !== DEMO.username || body.password !== DEMO.password) {
    return json({ error: "invalid_credentials", message: "Identifiant ou mot de passe incorrect" }, 401);
  }
  const token = await issueToken(body.username, "password");
  return json({ token, tokenType: "Bearer", expiresIn: 900 });
}
