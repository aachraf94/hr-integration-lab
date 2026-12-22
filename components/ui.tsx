"use client";

import { useState } from "react";

export function Section({ id, n, title, intro, children }: { id: string; n: string; title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-start gap-4">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-clap font-bold text-white">{n}</span>
        <div className="border-l-4 border-accent pl-4">
          <h2 className="text-2xl font-bold text-clap">{title}</h2>
          <div className="mt-2 max-w-3xl text-[15px] leading-relaxed text-slate-700">{intro}</div>
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function Tabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].key);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition ${
              active === t.key ? "border-accent text-clap" : "border-transparent text-slate-500 hover:text-clap"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} className={active === t.key ? "block" : "hidden"}>
          {t.content}
        </div>
      ))}
    </div>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border-l-4 border-clap bg-clap-light px-4 py-3 text-sm leading-relaxed text-nuit">{children}</div>;
}

export function Warn({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border-l-4 border-accent bg-orange-50 px-4 py-3 text-sm leading-relaxed text-nuit">{children}</div>;
}

export function CompareTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-clap text-left text-white">
            {head.map((h) => (
              <th key={h} className="px-4 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100 even:bg-slate-50">
              {r.map((c, j) => (
                <td key={j} className={`px-4 py-2 align-top ${j === 0 ? "font-semibold text-clap" : ""}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${ok ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-500" : "bg-accent"}`} />
      {children}
    </span>
  );
}
