"use client";

import { useCallback, useEffect, useState } from "react";
import { CodeBlock } from "./HttpConsole";
import { useEmployees } from "./useEmployees";
import { CompareTable, Warn } from "./ui";

interface Status {
  configured: boolean;
  exchange: { name: string; type: string };
  queues: { name: string; bindings: string[]; role: string }[];
  routingKeys: string[];
  depths?: Record<string, number>;
  error?: string;
}

export default function RabbitDemo() {
  const { employees } = useEmployees();
  const [st, setSt] = useState<Status | null>(null);
  const [key, setKey] = useState("employee.hired");
  const [emp, setEmp] = useState("1015");
  const [busy, setBusy] = useState<string | null>(null);
  const [routed, setRouted] = useState<string[]>([]);
  const [log, setLog] = useState<{ title: string; body: unknown } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/rabbitmq/status", { cache: "no-store" });
    setSt(await r.json());
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function call(path: string, body: unknown, tag: string) {
    setBusy(tag);
    setError(null);
    try {
      const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) {
        setError(j.message ?? "Erreur");
        return null;
      }
      setSt((s) => (s ? { ...s, depths: j.depths } : s));
      return j;
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    const j = await call("/api/rabbitmq/publish", { routingKey: key, employeeId: emp }, "pub");
    if (j) {
      setRouted(j.routedTo);
      setLog({ title: `Message publié sur l'exchange « ${j.exchange} » avec la routing key « ${j.routingKey} »`, body: j.message });
    }
  }

  async function consume(queue: string) {
    const j = await call("/api/rabbitmq/consume", { queue }, queue);
    if (j) {
      setRouted([]);
      setLog(
        j.message
          ? { title: `Message consommé depuis la file « ${queue} » puis acquitté (ack)`, body: j.message }
          : { title: `La file « ${queue} » est vide`, body: null },
      );
    }
  }

  return (
    <div className="space-y-5">
      {st && !st.configured && <Warn>Le broker RabbitMQ n&apos;est pas encore configuré sur ce serveur (variable CLOUDAMQP_URL).</Warn>}
      {st?.error && <Warn>Connexion au broker impossible : {st.error}</Warn>}

      <div className="grid gap-5 lg:grid-cols-[1fr_auto_1.4fr]">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-clap">Producteur (le SIRH)</p>
          <label className="block text-xs font-semibold text-slate-600">
            Routing key
            <select value={key} onChange={(e) => setKey(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-sm">
              {(st?.routingKeys ?? []).map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Salarié concerné
            <select value={emp} onChange={(e) => setEmp(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm">
              {employees.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.employeeId} · {e.firstName} {e.lastName}</option>)}
            </select>
          </label>
          <button onClick={publish} disabled={!st?.configured || busy !== null} className="w-full rounded bg-clap px-3 py-2 text-sm font-semibold text-white hover:bg-clap-dark disabled:opacity-40">
            {busy === "pub" ? "Publication..." : "Publier le message"}
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-clap/40 bg-clap-light px-5 py-4 text-center">
          <span className="text-xs uppercase tracking-wide text-slate-500">Exchange ({st?.exchange.type})</span>
          <span className="font-mono text-sm font-bold text-clap">{st?.exchange.name}</span>
          <span className="mt-2 text-2xl text-accent">→</span>
        </div>

        <div className="space-y-2">
          {(st?.queues ?? []).map((q) => (
            <div key={q.name} className={`flex items-center gap-3 rounded-lg border bg-white p-3 transition ${routed.includes(q.name) ? "border-accent ring-2 ring-accent/30" : "border-slate-200"}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-clap">{q.name}</span>
                  <span className="text-xs text-slate-500">{q.role}</span>
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500">liaisons : {q.bindings.join(", ")}</div>
              </div>
              <span className="rounded bg-nuit px-2 py-1 font-mono text-xs font-bold text-white">{st?.depths?.[q.name] ?? "-"} msg</span>
              <button onClick={() => consume(q.name)} disabled={!st?.configured || busy !== null} className="rounded border border-clap px-2.5 py-1 text-xs font-semibold text-clap hover:bg-clap hover:text-white disabled:opacity-40">
                {busy === q.name ? "..." : "Consommer"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {log && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-clap">{log.title}</p>
          {log.body !== null && <CodeBlock max="max-h-60">{JSON.stringify(log.body, null, 2)}</CodeBlock>}
        </div>
      )}

      <CompareTable
        head={["", "RabbitMQ", "Kafka"]}
        rows={[
          ["Nature", "Broker de messages (protocole AMQP)", "Journal d'événements distribué"],
          ["Routage", "Exchange (direct, topic, fanout) → files selon la routing key", "Topics découpés en partitions"],
          ["Après lecture", "Message supprimé après l'ack", "Message conservé (rétention) : on peut rejouer l'historique"],
          ["Consommateurs", "Se partagent les messages d'une file", "Chaque groupe lit à son rythme grâce à son offset"],
          ["Points forts", "Routage fin, files d'erreurs (dead letter), mise en œuvre simple", "Très gros volumes, streaming, historique"],
          ["Cas RH", "Prévenir paie, annuaire et audit à chaque embauche ou départ", "Flux continu d'événements analysés en temps réel"],
        ]}
      />
    </div>
  );
}
