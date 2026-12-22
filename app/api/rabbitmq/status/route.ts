import { json } from "@/lib/http";
import { EXCHANGE, QUEUES, ROUTING_KEYS, queueDepths, rabbitConfigured, withChannel } from "@/lib/rabbit";

export const dynamic = "force-dynamic";

export async function GET() {
  const topology = { exchange: { name: EXCHANGE, type: "topic" }, queues: QUEUES, routingKeys: ROUTING_KEYS };
  if (!rabbitConfigured()) return json({ configured: false, ...topology });
  try {
    const depths = await withChannel((ch) => queueDepths(ch));
    return json({ configured: true, ...topology, depths });
  } catch (e) {
    return json({ configured: true, ...topology, error: (e as Error).message }, 502);
  }
}
