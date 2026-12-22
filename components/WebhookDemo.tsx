"use client";

import { useCallback, useEffect, useState } from "react";
import { CodeBlock, statusColor } from "./HttpConsole";
import { useEmployees, notifyDataChanged } from "./useEmployees";
import { Note } from "./ui";

interface Delivery { target: string; url: string; status: number | null; durationMs: number; error?: string }
interface Received { eventId: string; eventType: string; employeeId: string; signatureValid: boolean; receivedAt: string; payload: { data?: { firstName?: string; lastName?: string } } }
interface TriggerResult { event: unknown; headers: Record<string, string>; deliveries: Delivery[] }

const LABEL: Record<string, string> = { "employee.hired": "Embauche", "employee.terminated": "Départ" };

export default function WebhookDemo() {
  const { employees } = useEmployees();
  const [id, setId] = useState("1016");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TriggerResult | null>(null);
  const [received, setReceived] = useState<Received[]>([]);

  const emp = employees.find((e) => e.employeeId === id);

  const loadReceived = useCallback(async () => {
    const r = await fetch("/api/webhook/receiver", { cache: "no-store" });
    setReceived((await r.json()).data);
  }, []);
  useEffect(() => {
    loadReceived();
  }, [loadReceived]);

  async function trigger(action: "hire" | "terminate") {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/webhook/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: id, action, targetUrl: target }),
      });
      const j = await r.json();
      if (!r.ok) {
        setError(j.message ?? "Erreur");
        return;
      }
      setResult(j);
      notifyDataChanged();
      await loadReceived();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-clap">1. Un événement RH se produit dans le SIRH</p>
          <select value={id} onChange={(e) => setId(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm">
            {employees.map((e) => (
              <option key={e.employeeId} value={e.employeeId}>
                {e.employeeId} · {e.firstName} {e.lastName} ({e.status === "active" ? "en poste" : "sorti"})
              </option>
            ))}
          </select>
          {emp && (
            <div className="rounded bg-slate-50 px-3 py-2 text-sm">
              <b>{emp.firstName} {emp.lastName}</b>, {emp.jobTitle}
              <br />
              Statut :{" "}
              {emp.status === "active" ? (
                <span className="font-semibold text-emerald-700">en poste depuis le {emp.hireDate}</span>
              ) : (
                <span className="font-semibold text-slate-600">sorti le {emp.terminationDate}</span>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => trigger("hire")} disabled={busy || emp?.status === "active"} className="flex-1 rounded bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">
              Embaucher
            </button>
            <button onClick={() => trigger("terminate")} disabled={busy || emp?.status === "terminated"} className="flex-1 rounded bg-accent px-3 py-2 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-40">
              Arrêter (départ)
            </button>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600" htmlFor="wh-url">URL externe abonnée (facultatif, HTTPS)</label>
            <input
              id="wh-url"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="https://webhook.site/votre-identifiant"
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
            />
            <p className="mt-1 text-xs text-slate-500">L&apos;événement est toujours envoyé au récepteur intégré, et aussi à cette URL si elle est renseignée.</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-clap">2. Le serveur envoie un POST signé à chaque abonné</p>
          {!result ? (
            <p className="text-sm text-slate-500">Cliquez sur « Embaucher » ou « Arrêter » pour déclencher un événement.</p>
          ) : (
            <>
              <div className="space-y-1.5">
                {result.deliveries.map((d) => (
                  <div key={d.url} className="flex items-center gap-2 text-xs">
                    <span className={`rounded px-2 py-0.5 font-mono font-bold text-white ${d.status ? statusColor(d.status) : "bg-red-600"}`}>{d.status ?? "échec"}</span>
                    <span className="font-semibold">{d.target}</span>
                    <span className="truncate font-mono text-slate-500">{d.url}</span>
                    <span className="ml-auto text-slate-500">{d.durationMs} ms</span>
                  </div>
                ))}
              </div>
              <CodeBlock max="max-h-40">
                {Object.entries(result.headers).map(([k, v]) => `${k}: ${v}`).join("\n")}
              </CodeBlock>
              <CodeBlock max="max-h-64">{JSON.stringify(result.event, null, 2)}</CodeBlock>
            </>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center border-b border-slate-200 bg-slate-50 px-4 py-2">
          <span className="text-sm font-semibold text-clap">3. Le récepteur vérifie la signature HMAC puis traite l&apos;événement</span>
          <button onClick={loadReceived} className="ml-auto text-xs text-slate-500 hover:text-clap">Actualiser</button>
        </div>
        {received.length === 0 ? (
          <p className="px-4 py-3 text-sm text-slate-500">Aucun événement reçu pour l&apos;instant.</p>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {received.map((r) => (
                <tr key={r.eventId + r.receivedAt} className="border-t border-slate-100">
                  <td className="px-4 py-1.5 font-mono text-xs text-slate-500">{new Date(r.receivedAt).toLocaleTimeString("fr-FR")}</td>
                  <td className="px-2 py-1.5">
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${r.eventType === "employee.hired" ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>
                      {r.eventType}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">{LABEL[r.eventType] ?? ""} de {r.payload?.data?.firstName} {r.payload?.data?.lastName} ({r.employeeId})</td>
                  <td className="px-2 py-1.5 font-mono text-xs text-slate-500">{r.eventId}</td>
                  <td className="px-4 py-1.5 text-right text-xs font-semibold">
                    {r.signatureValid ? <span className="text-emerald-700">signature valide</span> : <span className="text-red-600">signature invalide</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Note>
        <b>Signature :</b> <code className="font-mono">X-HR-Signature = sha256=HMAC(secret, timestamp + &quot;.&quot; + corps)</code>. Le récepteur recalcule la signature avec le secret partagé et refuse un horodatage de plus de 5 minutes (protection contre le rejeu).
        Secret de démonstration : <code className="font-mono">whsec_demo_hr_integration_lab</code>.
      </Note>
    </div>
  );
}
