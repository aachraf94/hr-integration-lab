import { json } from "@/lib/http";
import { getEmployee, updateEmployeeStatus } from "@/lib/store";
import { departmentById } from "@/lib/data";
import { checkExternalUrl, deliver, newEventId, sign, type Delivery } from "@/lib/webhook";

export const dynamic = "force-dynamic";

// POST /api/webhook/trigger  { "employeeId": "1016", "action": "terminate", "targetUrl": "https://..." }
// Change le statut du salarié, puis envoie l'événement signé (HMAC-SHA256) aux abonnés.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { employeeId?: string; action?: string; targetUrl?: string } | null;
  if (!body?.employeeId || (body.action !== "hire" && body.action !== "terminate")) {
    return json({ error: "invalid_request", message: "employeeId et action (hire ou terminate) sont obligatoires" }, 400);
  }

  let external: URL | null = null;
  if (body.targetUrl?.trim()) {
    try {
      external = await checkExternalUrl(body.targetUrl.trim());
    } catch (e) {
      return json({ error: "invalid_target", message: (e as Error).message }, 400);
    }
  }

  const current = await getEmployee(body.employeeId);
  if (!current) return json({ error: "not_found", message: `Aucun employé avec l'identifiant ${body.employeeId}` }, 404);
  if (body.action === "hire" && current.status === "active") {
    return json({ error: "conflict", message: "Ce salarié est déjà en poste" }, 409);
  }
  if (body.action === "terminate" && current.status === "terminated") {
    return json({ error: "conflict", message: "Ce salarié a déjà quitté l'entreprise" }, 409);
  }

  const today = new Date().toISOString().slice(0, 10);
  const updated = body.action === "hire"
    ? await updateEmployeeStatus(current.employeeId, "active", { hireDate: today, terminationDate: null })
    : await updateEmployeeStatus(current.employeeId, "terminated", { terminationDate: today });

  const event = {
    id: newEventId(),
    type: body.action === "hire" ? "employee.hired" : "employee.terminated",
    occurredAt: new Date().toISOString(),
    data: {
      employeeId: updated!.employeeId,
      firstName: updated!.firstName,
      lastName: updated!.lastName,
      jobTitle: updated!.jobTitle,
      department: departmentById(updated!.departmentId)?.name ?? null,
      status: updated!.status,
      hireDate: updated!.hireDate,
      terminationDate: updated!.terminationDate,
    },
  };
  const payload = JSON.stringify(event);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": "HR-Integration-Lab-Webhooks/1.0",
    "X-HR-Event": event.type,
    "X-HR-Delivery": event.id,
    "X-HR-Timestamp": timestamp,
    "X-HR-Signature": sign(timestamp, payload),
  };

  const origin = new URL(req.url).origin;
  const jobs: Promise<Delivery>[] = [deliver("récepteur intégré", `${origin}/api/webhook/receiver`, payload, headers)];
  if (external) jobs.push(deliver("URL externe", external.toString(), payload, headers));
  const deliveries = await Promise.all(jobs);

  return json({ employee: updated, event, headers, deliveries });
}
