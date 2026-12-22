import { json } from "@/lib/http";
import { DEMO, issueToken } from "@/lib/auth";

// POST /api/oauth/token  (application/x-www-form-urlencoded)
// grant_type=client_credentials&client_id=...&client_secret=...&scope=employees.read
export async function POST(req: Request) {
  const form = new URLSearchParams(await req.text());
  let clientId = form.get("client_id");
  let clientSecret = form.get("client_secret");

  const authz = req.headers.get("authorization");
  if (authz?.toLowerCase().startsWith("basic ")) {
    const [id, secret] = Buffer.from(authz.slice(6), "base64").toString("utf8").split(":");
    clientId = id;
    clientSecret = secret;
  }

  const noStore = { "Cache-Control": "no-store", Pragma: "no-cache" };
  if (form.get("grant_type") !== "client_credentials") {
    return json({ error: "unsupported_grant_type", error_description: "Seul client_credentials est supporté ici" }, 400, noStore);
  }
  if (clientId !== DEMO.clientId || clientSecret !== DEMO.clientSecret) {
    return json({ error: "invalid_client", error_description: "client_id ou client_secret incorrect" }, 401, noStore);
  }
  const scope = form.get("scope") || DEMO.scope;
  if (scope !== DEMO.scope) {
    return json({ error: "invalid_scope", error_description: `Scope autorisé : ${DEMO.scope}` }, 400, noStore);
  }
  const access_token = await issueToken(clientId, "client_credentials", scope);
  return json({ access_token, token_type: "Bearer", expires_in: 900, scope }, 200, noStore);
}
