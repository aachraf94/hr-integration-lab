import { connect } from "amqplib";

export const EXCHANGE = "hr.events";

// Topologie : un exchange de type topic, trois files abonnées selon des motifs de routing key.
export const QUEUES = [
  { name: "paie", bindings: ["employee.hired", "employee.terminated", "payroll.#"], role: "Système de paie" },
  { name: "acces-it", bindings: ["employee.*"], role: "Annuaire et comptes (Active Directory)" },
  { name: "audit", bindings: ["#"], role: "Journal d'audit (tous les messages)" },
] as const;

export const ROUTING_KEYS = ["employee.hired", "employee.terminated", "payroll.export.requested"] as const;

export const rabbitConfigured = () => Boolean(process.env.CLOUDAMQP_URL);

// Correspondance d'une routing key avec un motif topic : « * » = un mot, « # » = zéro ou plusieurs mots.
export function topicMatch(pattern: string, key: string): boolean {
  const p = pattern.split(".");
  const k = key.split(".");
  const m = (i: number, j: number): boolean => {
    if (i === p.length) return j === k.length;
    if (p[i] === "#") return m(i + 1, j) || (j < k.length && m(i, j + 1));
    if (j === k.length) return false;
    return (p[i] === "*" || p[i] === k[j]) && m(i + 1, j + 1);
  };
  return m(0, 0);
}

export async function withChannel<T>(fn: (ch: Awaited<ReturnType<Awaited<ReturnType<typeof connect>>["createChannel"]>>) => Promise<T>) {
  if (!rabbitConfigured()) throw new Error("RabbitMQ n'est pas configuré (variable CLOUDAMQP_URL absente)");
  const conn = await connect(process.env.CLOUDAMQP_URL!, { timeout: 8000 });
  try {
    const ch = await conn.createChannel();
    await ch.assertExchange(EXCHANGE, "topic", { durable: true });
    for (const q of QUEUES) {
      await ch.assertQueue(q.name, { durable: true, arguments: { "x-max-length": 100, "x-message-ttl": 86_400_000 } });
      for (const b of q.bindings) await ch.bindQueue(q.name, EXCHANGE, b);
    }
    return await fn(ch);
  } finally {
    await conn.close().catch(() => undefined);
  }
}

export async function queueDepths(ch: Parameters<Parameters<typeof withChannel>[0]>[0]) {
  const out: Record<string, number> = {};
  for (const q of QUEUES) out[q.name] = (await ch.checkQueue(q.name)).messageCount;
  return out;
}
