import { json } from "@/lib/http";
import { QUEUES, queueDepths, withChannel } from "@/lib/rabbit";

export const dynamic = "force-dynamic";

// POST /api/rabbitmq/consume  { "queue": "paie" }  ->  lit un message puis l'acquitte (ack)
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { queue?: string } | null;
  const queue = body?.queue ?? "";
  if (!QUEUES.some((q) => q.name === queue)) {
    return json({ error: "invalid_request", message: `queue doit être l'une de : ${QUEUES.map((q) => q.name).join(", ")}` }, 400);
  }
  try {
    const result = await withChannel(async (ch) => {
      const msg = await ch.get(queue, { noAck: false });
      if (!msg) return { message: null, depths: await queueDepths(ch) };
      let content: unknown = msg.content.toString();
      try {
        content = JSON.parse(String(content));
      } catch {}
      ch.ack(msg);
      await new Promise((r) => setTimeout(r, 100));
      return {
        message: {
          content,
          routingKey: msg.fields.routingKey,
          exchange: msg.fields.exchange,
          deliveryTag: msg.fields.deliveryTag,
          redelivered: msg.fields.redelivered,
          acked: true,
        },
        depths: await queueDepths(ch),
      };
    });
    return json({ queue, ...result });
  } catch (err) {
    return json({ error: "broker_error", message: (err as Error).message }, 502);
  }
}
