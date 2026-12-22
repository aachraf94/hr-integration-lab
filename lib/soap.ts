import { XMLParser } from "fast-xml-parser";
import { escapeXml } from "./http";
import { departmentById, type Employee } from "./data";

export const SOAP_NS = "urn:hr-integration-lab:employees";

export function wsdl(endpoint: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<wsdl:definitions name="EmployeeService"
    targetNamespace="${SOAP_NS}"
    xmlns:tns="${SOAP_NS}"
    xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"
    xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
    xmlns:xsd="http://www.w3.org/2001/XMLSchema">

  <wsdl:types>
    <xsd:schema targetNamespace="${SOAP_NS}" elementFormDefault="qualified">
      <xsd:complexType name="Employee">
        <xsd:sequence>
          <xsd:element name="employeeId" type="xsd:string"/>
          <xsd:element name="firstName" type="xsd:string"/>
          <xsd:element name="lastName" type="xsd:string"/>
          <xsd:element name="email" type="xsd:string"/>
          <xsd:element name="jobTitle" type="xsd:string"/>
          <xsd:element name="departmentId" type="xsd:string"/>
          <xsd:element name="departmentName" type="xsd:string"/>
          <xsd:element name="location" type="xsd:string"/>
          <xsd:element name="contractType" type="xsd:string"/>
          <xsd:element name="hireDate" type="xsd:date"/>
          <xsd:element name="status" type="xsd:string"/>
          <xsd:element name="terminationDate" type="xsd:date" minOccurs="0"/>
        </xsd:sequence>
      </xsd:complexType>
      <xsd:element name="GetEmployeeRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="employeeId" type="xsd:string"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>
      <xsd:element name="GetEmployeeResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="employee" type="tns:Employee"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>
      <xsd:element name="ListEmployeesRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="departmentId" type="xsd:string" minOccurs="0"/>
          <xsd:element name="status" type="xsd:string" minOccurs="0"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>
      <xsd:element name="ListEmployeesResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="employee" type="tns:Employee" minOccurs="0" maxOccurs="unbounded"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>
    </xsd:schema>
  </wsdl:types>

  <wsdl:message name="GetEmployeeInput"><wsdl:part name="body" element="tns:GetEmployeeRequest"/></wsdl:message>
  <wsdl:message name="GetEmployeeOutput"><wsdl:part name="body" element="tns:GetEmployeeResponse"/></wsdl:message>
  <wsdl:message name="ListEmployeesInput"><wsdl:part name="body" element="tns:ListEmployeesRequest"/></wsdl:message>
  <wsdl:message name="ListEmployeesOutput"><wsdl:part name="body" element="tns:ListEmployeesResponse"/></wsdl:message>

  <wsdl:portType name="EmployeePortType">
    <wsdl:operation name="GetEmployee">
      <wsdl:input message="tns:GetEmployeeInput"/>
      <wsdl:output message="tns:GetEmployeeOutput"/>
    </wsdl:operation>
    <wsdl:operation name="ListEmployees">
      <wsdl:input message="tns:ListEmployeesInput"/>
      <wsdl:output message="tns:ListEmployeesOutput"/>
    </wsdl:operation>
  </wsdl:portType>

  <wsdl:binding name="EmployeeBinding" type="tns:EmployeePortType">
    <soap:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/>
    <wsdl:operation name="GetEmployee">
      <soap:operation soapAction="${SOAP_NS}#GetEmployee"/>
      <wsdl:input><soap:body use="literal"/></wsdl:input>
      <wsdl:output><soap:body use="literal"/></wsdl:output>
    </wsdl:operation>
    <wsdl:operation name="ListEmployees">
      <soap:operation soapAction="${SOAP_NS}#ListEmployees"/>
      <wsdl:input><soap:body use="literal"/></wsdl:input>
      <wsdl:output><soap:body use="literal"/></wsdl:output>
    </wsdl:operation>
  </wsdl:binding>

  <wsdl:service name="EmployeeService">
    <wsdl:port name="EmployeePort" binding="tns:EmployeeBinding">
      <soap:address location="${endpoint}"/>
    </wsdl:port>
  </wsdl:service>
</wsdl:definitions>
`;
}

const parser = new XMLParser({ removeNSPrefix: true, ignoreAttributes: true, parseTagValue: false, trimValues: true });

export type SoapRequest =
  | { op: "GetEmployee"; employeeId: string }
  | { op: "ListEmployees"; departmentId?: string; status?: string };

export function parseSoap(body: string): SoapRequest {
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(body, true);
  } catch {
    throw new SoapError("Client", "XML mal formé");
  }
  const env = doc.Envelope as Record<string, unknown> | undefined;
  if (!env) throw new SoapError("Client", "Élément Envelope absent");
  const bodyEl = env.Body as Record<string, unknown> | undefined;
  if (!bodyEl || typeof bodyEl !== "object") throw new SoapError("Client", "Élément Body absent");

  if ("GetEmployeeRequest" in bodyEl) {
    const r = (bodyEl.GetEmployeeRequest ?? {}) as Record<string, unknown>;
    const employeeId = String(r.employeeId ?? "").trim();
    if (!employeeId) throw new SoapError("Client", "employeeId est obligatoire");
    return { op: "GetEmployee", employeeId };
  }
  if ("ListEmployeesRequest" in bodyEl) {
    const r = (bodyEl.ListEmployeesRequest || {}) as Record<string, unknown>;
    return {
      op: "ListEmployees",
      departmentId: r.departmentId ? String(r.departmentId) : undefined,
      status: r.status ? String(r.status) : undefined,
    };
  }
  throw new SoapError("Client", `Opération inconnue : ${Object.keys(bodyEl).join(", ") || "(vide)"}`);
}

export class SoapError extends Error {
  constructor(public code: "Client" | "Server", message: string) {
    super(message);
  }
}

function employeeXml(e: Employee, indent: string) {
  const d = departmentById(e.departmentId);
  const fields: [string, unknown][] = [
    ["employeeId", e.employeeId],
    ["firstName", e.firstName],
    ["lastName", e.lastName],
    ["email", e.email],
    ["jobTitle", e.jobTitle],
    ["departmentId", e.departmentId],
    ["departmentName", d?.name],
    ["location", e.location],
    ["contractType", e.contractType],
    ["hireDate", e.hireDate],
    ["status", e.status],
  ];
  if (e.terminationDate) fields.push(["terminationDate", e.terminationDate]);
  return [
    `${indent}<hr:employee>`,
    ...fields.map(([k, v]) => `${indent}  <hr:${k}>${escapeXml(v)}</hr:${k}>`),
    `${indent}</hr:employee>`,
  ].join("\n");
}

function envelope(inner: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:hr="${SOAP_NS}">
  <soap:Header/>
  <soap:Body>
${inner}
  </soap:Body>
</soap:Envelope>
`;
}

export function getEmployeeResponse(e: Employee) {
  return envelope(`    <hr:GetEmployeeResponse>\n${employeeXml(e, "      ")}\n    </hr:GetEmployeeResponse>`);
}

export function listEmployeesResponse(list: Employee[]) {
  return envelope(
    `    <hr:ListEmployeesResponse>\n${list.map((e) => employeeXml(e, "      ")).join("\n")}\n    </hr:ListEmployeesResponse>`,
  );
}

export function fault(code: "Client" | "Server", message: string) {
  return envelope(`    <soap:Fault>
      <faultcode>soap:${code}</faultcode>
      <faultstring>${escapeXml(message)}</faultstring>
    </soap:Fault>`);
}
