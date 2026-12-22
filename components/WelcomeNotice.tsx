"use client";

import { useEffect, useState } from "react";

const KEY = "hr-lab-notice-seen";

// Avertissement affiché à l'arrivée sur la plateforme (une fois par session de navigation).
export default function WelcomeNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem(KEY)) setOpen(true);
  }, []);

  function close() {
    sessionStorage.setItem(KEY, "1");
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-nuit/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="notice-title">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 bg-clap px-6 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-lg font-bold text-white">!</span>
          <h2 id="notice-title" className="text-lg font-bold text-white">Plateforme de démonstration</h2>
        </div>
        <div className="space-y-3 px-6 py-5 text-[15px] leading-relaxed text-nuit">
          <p>
            <b>HR Integration Lab</b> est un <b>projet personnel d&apos;entraînement</b>, réalisé par Achraf Abdelkebir à la suite
            d&apos;un entretien technique avec CLAP Partners, pour mettre en pratique les notions d&apos;intégration abordées.
          </p>
          <p>
            Ce n&apos;est <b>pas une plateforme officielle de CLAP Partners</b> et elle n&apos;est reliée à aucun de ses systèmes.
          </p>
          <p>
            <b>Toutes les données sont fictives</b> : les salariés, postes et départements ont été inventés pour l&apos;exercice.
          </p>
        </div>
        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-3">
          <button onClick={close} autoFocus className="rounded bg-clap px-5 py-2 text-sm font-semibold text-white hover:bg-clap-dark">
            J&apos;ai compris
          </button>
        </div>
      </div>
    </div>
  );
}
