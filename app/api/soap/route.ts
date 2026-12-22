import { xml } from "@/lib/http";
import { listEmployees, getEmployee } from "@/lib/store";
import { wsdl, parseSoap, SoapError, fault, getEmployeeResponse, listEmployeesResponse } from "@/lib/soap";

export const dynamic = "force-dynamic";

// GET /api/soap?wsdl  ->  contrat WSDL du service
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.has("wsdl")) return xml(wsdl(`${url.origin}/api/soap`));
  return xml(fault("Client", "Utilisez POST avec une enveloppe SOAP, ou GET ?wsdl pour le contrat"), 405, { Allow: "GET, POST" });
}

// POST /api/soap  (Content-Type: text/xml, SOAPAction: urn:hr-integration-lab:employees#GetEmployee)
export async function POST(req: Request) {
  try {
    const request = parseSoap(await req.text());
    if (request.op === "GetEmployee") {
      const e = await getEmployee(request.employeeId);
      if (!e) return xml(fault("Client", `Aucun employé avec l'identifiant ${request.employeeId}`), 500);
      return xml(getEmployeeResponse(e));
    }
    const list = (await listEmployees())
      .filter((e) => !request.departmentId || e.departmentId === request.departmentId)
      .filter((e) => !request.status || e.status === request.status);
    return xml(listEmployeesResponse(list));
  } catch (e) {
    if (e instanceof SoapError) return xml(fault(e.code, e.message), 500);
    return xml(fault("Server", "Erreur interne"), 500);
  }
}
