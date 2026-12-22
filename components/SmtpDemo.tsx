"use client";

import { useState } from "react";
import { Note, Warn } from "./ui";

interface Line { dir: "C" | "S" | "i"; text: string }
interface Result { ok: boolean; messageId?: string; response?: string; error?: string; message?: string; lines?: Line[] }

const STEPS: [string, string][] = [
  ["EHLO", "le client se présente, le serveur liste ses capacités"],
  ["STARTTLS", "la connexion passe en chiffré (TLS)"],
  ["AUTH", "authentification du compte d'envoi"],
  ["MAIL FROM", "l'expéditeur de l'enveloppe"],
  ["RCPT TO", "le destinataire"],
  ["DATA", "le contenu (en-têtes + corps), terminé par une ligne « . »"],
  ["QUIT", "fin de la session"],
];

export default function SmtpDemo({ configured }: { configured: boolean }) {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRes(null);
    try {
      const r = await fetch("/api/smtp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to }) });
      setRes(await r.json());
    } catch {
      setRes({ ok: false, error: "Erreur réseau" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {!configured && <Warn>L&apos;envoi SMTP n&apos;est pas encore configuré sur ce serveur.</Warn>}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-4">
          <form onSubmit={send} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
            <label htmlFor="smtp-to" className="block text-sm font-semibold text-clap">Votre adresse e-mail</label>
            <input
              id="smtp-to"
              type="email"
              required
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="prenom.nom@entreprise.fr"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-clap focus:outline-none"
            />
            <button disabled={busy || !configured} className="w-full rounded bg-clap px-3 py-2 text-sm font-semibold text-white hover:bg-clap-dark disabled:opacity-40">
              {busy ? "Envoi en cours..." : "Envoyer un e-mail de test"}
            </button>
            <p className="text-xs leading-relaxed text-slate-500">
              Un vrai e-mail au contenu fixe est envoyé à cette adresse (3 envois par heure au maximum). L&apos;adresse n&apos;est pas conservée.
            </p>
          </form>
          <ol className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-4 text-sm">
            {STEPS.map(([c, d]) => (
              <li key={c} className="flex gap-2">
                <code className="w-24 shrink-0 font-mono text-xs font-bold text-clap">{c}</code>
                <span className="text-slate-700">{d}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-nuit">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-slate-300">
            <span className="font-semibold text-white">Dialogue SMTP</span>
            <span><span className="text-accent">C:</span> client (la plateforme) · <span className="text-sky-300">S:</span> serveur SMTP</span>
          </div>
          <div className="code max-h-[460px] overflow-auto p-4 text-slate-100">
            {!res && !busy && <span className="text-slate-400">Le dialogue s&apos;affichera ici après l&apos;envoi.</span>}
            {busy && <span className="text-slate-400">Connexion au serveur SMTP...</span>}
            {res?.lines?.map((l, i) => (
              <div key={i} className={l.dir === "i" ? "text-slate-400 italic" : ""}>
                {l.dir !== "i" && <span className={l.dir === "C" ? "font-bold text-accent" : "font-bold text-sky-300"}>{l.dir}: </span>}
                {l.text}
              </div>
            ))}
            {res && (
              <div className={`mt-3 border-t border-white/10 pt-3 font-semibold ${res.ok ? "text-emerald-400" : "text-red-400"}`}>
                {res.ok ? `E-mail accepté par le serveur (${res.response}). Pensez à vérifier les indésirables.` : `Échec : ${res.message ?? res.error}`}
              </div>
            )}
          </div>
        </div>
      </div>
      <Note>
        <b>Ports :</b> 25 entre serveurs, <b>587</b> pour la soumission avec STARTTLS (utilisé ici), 465 en TLS direct. La lecture des e-mails passe par d&apos;autres protocoles (IMAP, POP3).
        La délivrabilité repose sur <b>SPF</b>, <b>DKIM</b> et <b>DMARC</b>. Dans SAP CPI, l&apos;adaptateur <b>Mail</b> utilise SMTP, par exemple pour alerter en cas d&apos;échec d&apos;une interface.
      </Note>
    </div>
  );
}
