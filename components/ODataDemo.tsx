"use client";

import { useState } from "react";
import HttpConsole from "./HttpConsole";
import { Note } from "./ui";

const PRESETS: { label: string; url: string }[] = [
  { label: "Document de service", url: "/api/odata" },
  { label: "$metadata", url: "/api/odata/$metadata" },
  { label: "$filter", url: "/api/odata/Employees?$filter=departmentId eq 'D05' and status eq 'active'" },
  { label: "$select", url: "/api/odata/Employees?$select=employeeId,lastName,jobTitle&$top=5" },
  { label: "$expand", url: "/api/odata/Employees('1019')?$expand=Department" },
  { label: "$orderby + $top", url: "/api/odata/Employees?$orderby=hireDate desc&$top=3&$select=lastName,hireDate" },
  { label: "contains()", url: "/api/odata/Employees?$filter=contains(jobTitle,'paie')&$count=true" },
  { label: "Département + salariés", url: "/api/odata/Departments('D04')?$expand=Employees" },
];

export default function ODataDemo() {
  const [url, setUrl] = useState(PRESETS[2].url);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => setUrl(p.url)}
            className={`rounded-full border px-3 py-1 font-mono text-xs transition ${
              url === p.url ? "border-clap bg-clap text-white" : "border-slate-300 bg-white text-slate-700 hover:border-clap hover:text-clap"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <HttpConsole title="Requête OData (modifiable)" method="GET" url={url} editableUrl label="Exécuter" />
      <p className="text-xs text-slate-500">
        Opérateurs : <code className="font-mono">eq ne gt ge lt le and or not</code>, fonctions <code className="font-mono">contains startswith endswith</code>.
        Propriétés : employeeId, firstName, lastName, jobTitle, departmentId, location, contractType, hireDate, status...
      </p>
      <Note>
        <b>Dans SAP SuccessFactors :</b> OData est l&apos;API principale (V2, et V4 pour certains modules). On y retrouve les entités <code className="font-mono">User</code>, <code className="font-mono">PerPerson</code>, <code className="font-mono">EmpEmployment</code>, <code className="font-mono">EmpJob</code>, et l&apos;opération <code className="font-mono">upsert</code>, très utilisée pour l&apos;import de données en migration.
      </Note>
    </div>
  );
}
