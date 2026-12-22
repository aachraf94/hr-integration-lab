import { json } from "@/lib/http";
import { listReceived, saveReceived } from "@/lib/store";
import { verify } from "@/lib/webhook";

export const dynamic = "force-dynamic";

// Récepteur intégré : vérifie la signature HMAC et l'horodatage, puis enregistre l'événement.
export async function POST(req: Request) {
  const raw = await req.text();
  const valid = verify(req.headers.get("x-hr-timestamp"), raw, req.headers.get("x-hr-signature"));
  let ev: { id?: string; type?: string; data?: { employeeId?: string } } = {};
  try {
    ev = JSON.parse(raw);
  } catch {
    return json({ received: false, error: "JSON invalide" }, 400);
  }
  await saveReceived({
    eventId: ev.id ?? "inconnu",
    eventType: ev.type ?? "inconnu",
    employeeId: ev.data?.employeeId ?? "",
    signatureValid: valid,
    payload: ev,
  });
  if (!valid) return json({ received: true, signatureValid: false }, 401);
  return json({ received: true, signatureValid: true });
}

export async function GET() {
  return json({ data: await listReceived(15) });
}
