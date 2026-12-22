"use client";

import { useState } from "react";
import HttpConsole from "./HttpConsole";
import { CompareTable, Note } from "./ui";

const soapGet = (id: string) => `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:hr="urn:hr-integration-lab:employees">
  <soap:Header/>
  <soap:Body>
    <hr:GetEmployeeRequest>
      <hr:employeeId>${id}</hr:employeeId>
    </hr:GetEmployeeRequest>
  </soap:Body>
</soap:Envelope>`;

const soapList = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:hr="urn:hr-integration-lab:employees">
  <soap:Body>
    <hr:ListEmployeesRequest>
      <hr:departmentId>D04</hr:departmentId>
      <hr:status>active</hr:status>
    </hr:ListEmployeesRequest>
  </soap:Body>
</soap:Envelope>`;

export default function ExchangeDemo() {
  const [id, setId] = useState("1013");

  return (
    <div className="space-y-5">
      <CompareTable
        head={["", "REST", "SOAP"]}
        rows={[
          ["Nature", "Style d'architecture", "Protocole normé (W3C)"],
          ["Format", "JSON le plus souvent (aussi XML)", "XML uniquement : Envelope, Header, Body, Fault"],
          ["Contrat", "Facultatif (OpenAPI)", "Obligatoire : WSDL"],
          ["Verbes HTTP", "GET, POST, PUT, PATCH, DELETE sur des ressources", "POST pour toutes les opérations"],
          ["Erreurs", "Codes HTTP (400, 401, 404, 500...)", "Élément soap:Fault"],
          ["Sécurité", "HTTPS + OAuth 2.0 / JWT", "HTTPS + WS-Security (signature, chiffrement)"],
          ["Usage", "API web et mobiles, intégrations modernes", "Systèmes d'entreprise, contrats stricts (paie, banque)"],
        ]}
      />

      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <label className="text-sm font-semibold text-clap" htmlFor="emp-id">Même salarié, deux formats :</label>
        <input id="emp-id" value={id} onChange={(e) => setId(e.target.value.trim())} className="w-24 rounded border border-slate-300 px-2 py-1 font-mono text-sm" />
        <span className="text-xs text-slate-500">identifiant de 1001 à 1024</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <HttpConsole title="REST : une ressource, une URL" method="GET" url={`/api/rest/employees/${id}`} label="Appeler" />
        <HttpConsole
          title="SOAP : une enveloppe XML envoyée en POST"
          method="POST"
          url="/api/soap"
          headers={{ "Content-Type": "text/xml; charset=utf-8", SOAPAction: "urn:hr-integration-lab:employees#GetEmployee" }}
          body={soapGet(id)}
          editableBody
          label="Appeler"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <HttpConsole title="SOAP : le contrat WSDL" method="GET" url="/api/soap?wsdl" label="Afficher" />
        <HttpConsole
          title="SOAP : opération ListEmployees (filtrée)"
          method="POST"
          url="/api/soap"
          headers={{ "Content-Type": "text/xml; charset=utf-8", SOAPAction: "urn:hr-integration-lab:employees#ListEmployees" }}
          body={soapList}
          editableBody
          label="Appeler"
        />
      </div>

      <Note>
        <b>Dans SAP SuccessFactors :</b> la <b>Compound Employee API</b> est une API SOAP, utilisée pour les extractions vers la paie (en mode delta) ; les API plus récentes sont en <b>OData</b>, donc de type REST.
      </Note>
    </div>
  );
}
