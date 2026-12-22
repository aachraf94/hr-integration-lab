import { json } from "@/lib/http";
import { getEmployee } from "@/lib/store";
import { EXCHANGE, QUEUES, ROUTING_KEYS, queueDepths, topicMatch, withChannel } from "@/lib/rabbit";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";

// POST /api/rabbitmq/publish  { "routingKey": "employee.hired", "employeeId": "1015" }
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { routingKey?: string; employeeId?: string } | null;
  const routingKey = body?.routingKey ?? "";
  if (!(ROUTING_KEYS as readonly string[]).includes(routingKey)) {
    return json({ error: "invalid_request", message: `routingKey doit être l'une de : ${ROUTING_KEYS.join(", ")}` }, 400);
  }
  const e = body?.employeeId ? await getEmployee(body.employeeId) : null;
  const message = {
    messageId: randomUUID(),
    routingKey,
    publishedAt: new Date().toISOString(),
    employee: e ? { employeeId: e.employeeId, firstName: e.firstName, lastName: e.lastName, jobTitle: e.jobTitle } : null,
  };
  try {
    const depths = await withChannel(async (ch) => {
      ch.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(message)), {
        persistent: true,
        contentType: "application/json",
        messageId: message.messageId,
      });
      await new Promise((r) => setTimeout(r, 150));
      return queueDepths(ch);
    });
    const routedTo = QUEUES.filter((q) => q.bindings.some((b) => topicMatch(b, routingKey))).map((q) => q.name);
    return json({ published: true, exchange: EXCHANGE, routingKey, routedTo, message, depths });
  } catch (err) {
    return json({ error: "broker_error", message: (err as Error).message }, 502);
  }
}
