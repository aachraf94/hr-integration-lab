import { json } from "@/lib/http";
import { authenticate } from "@/lib/auth";
import { listEmployees } from "@/lib/store";

export const dynamic = "force-dynamic";

// Ressource protégée : accepte Basic, X-API-Key, Bearer (JWT de connexion ou jeton OAuth 2.0).
export async function GET(req: Request) {
  const auth = await authenticate(req.headers);
  if (!auth.ok) {
    return json({ error: "unauthorized", message: auth.error }, 401, {
      "WWW-Authenticate": 'Basic realm="hr-integration-lab", Bearer realm="hr-integration-lab"',
    });
  }
  const list = await listEmployees();
  return json({
    authenticatedWith: auth.method,
    subject: auth.subject,
    detail: auth.detail,
    count: list.length,
    data: list.slice(0, 3).map((e) => ({ employeeId: e.employeeId, firstName: e.firstName, lastName: e.lastName, jobTitle: e.jobTitle })),
  });
}
