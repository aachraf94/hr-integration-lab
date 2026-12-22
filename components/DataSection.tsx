"use client";

import { useState } from "react";
import { useEmployees, notifyDataChanged } from "./useEmployees";

export default function DataSection() {
  const { employees } = useEmployees();
  const [dep, setDep] = useState("");
  const [busy, setBusy] = useState(false);
  const deps = Array.from(new Map(employees.map((e) => [e.departmentId, e.departmentName])).entries()).sort();
  const list = employees.filter((e) => !dep || e.departmentId === dep);

  async function reset() {
    setBusy(true);
    await fetch("/api/admin/reset", { method: "POST" });
    notifyDataChanged();
    setBusy(false);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="text-sm font-semibold text-clap">{list.length} salariés</span>
        <select value={dep} onChange={(e) => setDep(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1 text-sm">
          <option value="">Tous les départements</option>
          {deps.map(([id, name]) => (
            <option key={id} value={id}>{id} · {name}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500">Source : <code className="font-mono">GET /api/rest/employees</code></span>
        <button onClick={reset} disabled={busy} className="ml-auto rounded border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:border-clap hover:text-clap disabled:opacity-50">
          {busy ? "..." : "Réinitialiser les données"}
        </button>
      </div>
      <div className="max-h-96 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-slate-500 shadow-[0_1px_0_#e2e8f0]">
            <tr>
              {["ID", "Nom", "Poste", "Département", "Site", "Contrat", "Entrée", "Statut"].map((h) => (
                <th key={h} className="px-3 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.employeeId} className="border-t border-slate-100 hover:bg-clap-light/40">
                <td className="px-3 py-1.5 font-mono text-xs">{e.employeeId}</td>
                <td className="px-3 py-1.5 font-medium">{e.firstName} {e.lastName}</td>
                <td className="px-3 py-1.5">{e.jobTitle}</td>
                <td className="px-3 py-1.5 text-slate-600">{e.departmentName}</td>
                <td className="px-3 py-1.5 text-slate-600">{e.location}</td>
                <td className="px-3 py-1.5 text-slate-600">{e.contractType}</td>
                <td className="px-3 py-1.5 font-mono text-xs">{e.hireDate}</td>
                <td className="px-3 py-1.5">
                  {e.status === "active" ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">En poste</span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Sorti le {e.terminationDate}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
