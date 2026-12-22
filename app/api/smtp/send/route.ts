import { json, clientIp } from "@/lib/http";
import { hashIp, logSmtp, smtpCounts } from "@/lib/store";
import { sendTestMail, smtpConfigured } from "@/lib/smtp";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const PER_IP_HOUR = 3;
const PER_DAY = 40;

// POST /api/smtp/send  { "to": "prenom.nom@exemple.fr" }  ->  envoi réel, contenu fixe
export async function POST(req: Request) {
  if (!smtpConfigured()) return json({ error: "not_configured", message: "L'envoi SMTP n'est pas configuré sur ce serveur" }, 503);
  const body = (await req.json().catch(() => null)) as { to?: string } | null;
  const to = body?.to?.trim() ?? "";
  if (!/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-zA-Z]{2,}$/.test(to) || to.length > 254) {
    return json({ error: "invalid_email", message: "Adresse e-mail invalide" }, 400);
  }

  const ipHash = hashIp(clientIp(req));
  const counts = await smtpCounts(ipHash);
  if (counts.ipLastHour >= PER_IP_HOUR) {
    return json({ error: "rate_limited", message: `Limite atteinte : ${PER_IP_HOUR} envois par heure` }, 429);
  }
  if (counts.allLastDay >= PER_DAY) {
    return json({ error: "rate_limited", message: "Limite quotidienne de la plateforme atteinte, réessayez demain" }, 429);
  }

  await logSmtp(ipHash);
  const result = await sendTestMail(to);
  return json(result, result.ok ? 200 : 502);
}
