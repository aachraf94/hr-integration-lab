import { json, xml } from "@/lib/http";
import { listEmployees } from "@/lib/store";
import { departments } from "@/lib/data";
import { ENTITY_SETS, ODataError, applyQuery, metadataXml, shape } from "@/lib/odata";

export const dynamic = "force-dynamic";

const ODATA_HEADERS = { "OData-Version": "4.0" };

export async function GET(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const url = new URL(req.url);
  const base = `${url.origin}/api/odata`;
  const segs = ((await params).path ?? []).map((s) => decodeURIComponent(s));

  try {
    if (segs.length === 0) {
      return json({
        "@odata.context": `${base}/$metadata`,
        value: Object.keys(ENTITY_SETS).map((n) => ({ name: n, kind: "EntitySet", url: n })),
      }, 200, ODATA_HEADERS);
    }
    if (segs.length === 1 && segs[0] === "$metadata") return xml(metadataXml(), 200, ODATA_HEADERS);

    const m = /^(\w+)(?:\((?:'([^']*)'|([^)]*))\))?$/.exec(segs[0]);
    const def = m ? ENTITY_SETS[m[1]] : undefined;
    if (!m || !def || segs.length > 1) throw new ODataError(404, `Ressource inconnue : ${segs.join("/")}`);

    const employees = (await listEmployees()) as unknown as Record<string, unknown>[];
    const deps = departments as unknown as Record<string, unknown>[];
    const rows = def.name === "Employees" ? employees : deps;

    const expand = (nav: string, row: Record<string, unknown>) => {
      if (nav === "Department") return deps.find((d) => d.departmentId === row.departmentId) ?? null;
      return employees.filter((e) => e.departmentId === row.departmentId);
    };

    const key = m[2] ?? m[3];
    if (key !== undefined) {
      const row = rows.find((r) => r[def.key] === key);
      if (!row) throw new ODataError(404, `Aucune entité ${def.type} avec la clé '${key}'`);
      return json({ "@odata.context": `${base}/$metadata#${def.name}/$entity`, ...shape(def, row, url.searchParams, expand) }, 200, ODATA_HEADERS);
    }

    const { rows: out, count } = applyQuery(def, rows, url.searchParams, expand);
    const withCount = url.searchParams.get("$count") === "true";
    return json({
      "@odata.context": `${base}/$metadata#${def.name}`,
      ...(withCount ? { "@odata.count": count } : {}),
      value: out,
    }, 200, ODATA_HEADERS);
  } catch (e) {
    if (e instanceof ODataError) {
      return json({ error: { code: String(e.status), message: e.message } }, e.status, ODATA_HEADERS);
    }
    throw e;
  }
}
