import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { lookup } from "node:dns/promises";
import net from "node:net";

export const webhookSecret = () => process.env.WEBHOOK_SECRET || "whsec_demo_hr_integration_lab";

export function sign(timestamp: string, body: string) {
  return "sha256=" + createHmac("sha256", webhookSecret()).update(`${timestamp}.${body}`).digest("hex");
}

export function verify(timestamp: string | null, body: string, signature: string | null) {
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(sign(timestamp, body));
  const got = Buffer.from(signature);
  return expected.length === got.length && timingSafeEqual(expected, got);
}

export const newEventId = () => `evt_${randomUUID().replace(/-/g, "").slice(0, 20)}`;

// Protection SSRF : une URL externe doit être en HTTPS et ne pas viser une adresse interne.
function isPrivate(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivate(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") ||
    v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff");
}

export async function checkExternalUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("URL invalide");
  }
  if (url.protocol !== "https:") throw new Error("Seules les URL en HTTPS sont acceptées");
  if (url.username || url.password) throw new Error("Les identifiants dans l'URL ne sont pas acceptés");
  if (url.port && url.port !== "443") throw new Error("Seul le port 443 est accepté");
  const addrs = await lookup(url.hostname, { all: true }).catch(() => {
    throw new Error("Nom de domaine introuvable");
  });
  if (addrs.length === 0 || addrs.some((a) => isPrivate(a.address))) {
    throw new Error("Adresse interne ou réservée refusée");
  }
  return url;
}

export interface Delivery {
  target: "récepteur intégré" | "URL externe";
  url: string;
  status: number | null;
  durationMs: number;
  error?: string;
}

export async function deliver(target: Delivery["target"], url: string, body: string, headers: Record<string, string>): Promise<Delivery> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    return { target, url, status: res.status, durationMs: Date.now() - start };
  } catch (e) {
    return { target, url, status: null, durationMs: Date.now() - start, error: e instanceof Error ? e.message : "Échec de l'envoi" };
  }
}
