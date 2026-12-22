// Mini service OData V4 (lecture seule) : $metadata, $filter, $select, $expand, $orderby, $top, $skip, $count.

export class ODataError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Rec = Record<string, unknown>;
type Value = string | number | boolean | null;

// ---------------------------------------------------------------- $filter

type Token =
  | { t: "str"; v: string }
  | { t: "num"; v: number }
  | { t: "id"; v: string }
  | { t: "("; v: "(" }
  | { t: ")"; v: ")" }
  | { t: ","; v: "," };

function tokenize(s: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "(" || c === ")" || c === ",") { out.push({ t: c, v: c } as Token); i++; continue; }
    if (c === "'") {
      let v = "";
      i++;
      for (;;) {
        if (i >= s.length) throw new ODataError(400, "Chaîne non fermée dans $filter");
        if (s[i] === "'") {
          if (s[i + 1] === "'") { v += "'"; i += 2; continue; }
          i++;
          break;
        }
        v += s[i++];
      }
      out.push({ t: "str", v });
      continue;
    }
    const num = /^-?\d+(\.\d+)?/.exec(s.slice(i));
    if (num && (c === "-" || /\d/.test(c))) { out.push({ t: "num", v: Number(num[0]) }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_/]*/.exec(s.slice(i));
    if (id) { out.push({ t: "id", v: id[0] }); i += id[0].length; continue; }
    throw new ODataError(400, `Caractère inattendu dans $filter : « ${c} »`);
  }
  return out;
}

type Pred = (r: Rec) => boolean;
type Operand = (r: Rec) => Value;
const CMP = ["eq", "ne", "gt", "ge", "lt", "le"];
const FUNCS = ["contains", "startswith", "endswith"];

export function compileFilter(expr: string, fields: string[]): Pred {
  const toks = tokenize(expr);
  let p = 0;
  const peek = () => toks[p];
  const isWord = (w: string) => peek()?.t === "id" && peek()!.v.toString().toLowerCase() === w;
  const expect = (t: Token["t"]) => {
    if (peek()?.t !== t) throw new ODataError(400, `« ${t} » attendu dans $filter`);
    return toks[p++];
  };

  const operand = (): Operand => {
    const tk = toks[p++];
    if (!tk) throw new ODataError(400, "Expression $filter incomplète");
    if (tk.t === "str" || tk.t === "num") return () => tk.v;
    if (tk.t === "id") {
      const w = String(tk.v);
      if (w === "null") return () => null;
      if (w === "true" || w === "false") return () => w === "true";
      if (!fields.includes(w)) throw new ODataError(400, `Propriété inconnue : ${w}`);
      return (r) => (r[w] ?? null) as Value;
    }
    throw new ODataError(400, "Opérande attendu dans $filter");
  };

  const primary = (): Pred => {
    if (peek()?.t === "(") {
      p++;
      const e = orExpr();
      expect(")");
      return e;
    }
    if (peek()?.t === "id" && FUNCS.includes(String(peek()!.v).toLowerCase()) && toks[p + 1]?.t === "(") {
      const fn = String(toks[p++].v).toLowerCase();
      p++;
      const a = operand();
      expect(",");
      const b = operand();
      expect(")");
      return (r) => {
        const x = String(a(r) ?? "").toLowerCase();
        const y = String(b(r) ?? "").toLowerCase();
        return fn === "contains" ? x.includes(y) : fn === "startswith" ? x.startsWith(y) : x.endsWith(y);
      };
    }
    const left = operand();
    const op = peek();
    if (op?.t !== "id" || !CMP.includes(String(op.v).toLowerCase())) {
      throw new ODataError(400, `Opérateur de comparaison attendu (${CMP.join(", ")})`);
    }
    p++;
    const right = operand();
    const o = String(op.v).toLowerCase();
    return (r) => {
      const a = left(r);
      const b = right(r);
      switch (o) {
        case "eq": return a === b;
        case "ne": return a !== b;
        case "gt": return a !== null && b !== null && a > b;
        case "ge": return a !== null && b !== null && a >= b;
        case "lt": return a !== null && b !== null && a < b;
        default: return a !== null && b !== null && a <= b;
      }
    };
  };

  const unary = (): Pred => {
    if (isWord("not")) {
      p++;
      const e = unary();
      return (r) => !e(r);
    }
    return primary();
  };
  const andExpr = (): Pred => {
    let e = unary();
    while (isWord("and")) {
      p++;
      const l = e, r = unary();
      e = (x) => l(x) && r(x);
    }
    return e;
  };
  function orExpr(): Pred {
    let e = andExpr();
    while (isWord("or")) {
      p++;
      const l = e, r = andExpr();
      e = (x) => l(x) || r(x);
    }
    return e;
  }

  const pred = orExpr();
  if (p < toks.length) throw new ODataError(400, `Élément inattendu dans $filter : ${toks[p].v}`);
  return pred;
}

// ---------------------------------------------------------------- Options de requête

export interface EntitySetDef {
  name: string;
  type: string;
  key: string;
  fields: string[];
  navs: Record<string, { target: string; many: boolean }>;
}

export const ENTITY_SETS: Record<string, EntitySetDef> = {
  Employees: {
    name: "Employees",
    type: "Employee",
    key: "employeeId",
    fields: ["employeeId", "firstName", "lastName", "email", "jobTitle", "departmentId", "location", "contractType", "hireDate", "managerId", "status", "terminationDate"],
    navs: { Department: { target: "Departments", many: false } },
  },
  Departments: {
    name: "Departments",
    type: "Department",
    key: "departmentId",
    fields: ["departmentId", "name", "costCenter", "location"],
    navs: { Employees: { target: "Employees", many: true } },
  },
};

export function applyQuery(
  def: EntitySetDef,
  rows: Rec[],
  sp: URLSearchParams,
  expandResolver: (nav: string, row: Rec) => unknown,
) {
  const known = ["$filter", "$select", "$expand", "$orderby", "$top", "$skip", "$count", "$format"];
  for (const k of sp.keys()) {
    if (k.startsWith("$") && !known.includes(k)) throw new ODataError(400, `Option de requête non supportée : ${k}`);
  }

  let out = rows;
  const filter = sp.get("$filter");
  if (filter) out = out.filter(compileFilter(filter, def.fields));
  const count = out.length;

  const orderby = sp.get("$orderby");
  if (orderby) {
    const parts = orderby.split(",").map((s) => {
      const [f, dir = "asc"] = s.trim().split(/\s+/);
      if (!def.fields.includes(f)) throw new ODataError(400, `Propriété inconnue dans $orderby : ${f}`);
      return { f, desc: dir.toLowerCase() === "desc" };
    });
    out = [...out].sort((a, b) => {
      for (const { f, desc } of parts) {
        const x = String(a[f] ?? ""), y = String(b[f] ?? "");
        if (x !== y) return (x < y ? -1 : 1) * (desc ? -1 : 1);
      }
      return 0;
    });
  }

  const skip = Number(sp.get("$skip") ?? 0);
  const top = sp.get("$top") !== null ? Number(sp.get("$top")) : undefined;
  if (!Number.isInteger(skip) || skip < 0 || (top !== undefined && (!Number.isInteger(top) || top < 0))) {
    throw new ODataError(400, "$top et $skip doivent être des entiers positifs");
  }
  out = out.slice(skip, top !== undefined ? skip + top : undefined);

  return { rows: out.map((r) => shape(def, r, sp, expandResolver)), count };
}

export function shape(def: EntitySetDef, row: Rec, sp: URLSearchParams, expandResolver: (nav: string, row: Rec) => unknown) {
  const select = sp.get("$select");
  const expand = sp.get("$expand");
  let fields = def.fields;
  if (select) {
    fields = select.split(",").map((s) => s.trim()).filter(Boolean);
    for (const f of fields) {
      if (!def.fields.includes(f)) throw new ODataError(400, `Propriété inconnue dans $select : ${f}`);
    }
  }
  const o: Rec = {};
  for (const f of fields) o[f] = row[f] ?? null;
  if (expand) {
    for (const nav of expand.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (!def.navs[nav]) throw new ODataError(400, `Propriété de navigation inconnue dans $expand : ${nav}`);
      o[nav] = expandResolver(nav, row);
    }
  }
  return o;
}

// ---------------------------------------------------------------- $metadata

export function metadataXml() {
  const prop = (n: string, t = "Edm.String", nullable = false) =>
    `        <Property Name="${n}" Type="${t}"${nullable ? "" : ' Nullable="false"'}/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:DataServices>
    <Schema Namespace="HR" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityType Name="Employee">
        <Key><PropertyRef Name="employeeId"/></Key>
${[
  prop("employeeId"), prop("firstName"), prop("lastName"), prop("email"), prop("jobTitle"),
  prop("departmentId"), prop("location"), prop("contractType"), prop("hireDate", "Edm.Date"),
  prop("managerId", "Edm.String", true), prop("status"), prop("terminationDate", "Edm.Date", true),
].join("\n")}
        <NavigationProperty Name="Department" Type="HR.Department" Nullable="false">
          <ReferentialConstraint Property="departmentId" ReferencedProperty="departmentId"/>
        </NavigationProperty>
      </EntityType>
      <EntityType Name="Department">
        <Key><PropertyRef Name="departmentId"/></Key>
${[prop("departmentId"), prop("name"), prop("costCenter"), prop("location")].join("\n")}
        <NavigationProperty Name="Employees" Type="Collection(HR.Employee)"/>
      </EntityType>
      <EntityContainer Name="HRService">
        <EntitySet Name="Employees" EntityType="HR.Employee">
          <NavigationPropertyBinding Path="Department" Target="Departments"/>
        </EntitySet>
        <EntitySet Name="Departments" EntityType="HR.Department">
          <NavigationPropertyBinding Path="Employees" Target="Employees"/>
        </EntitySet>
      </EntityContainer>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>
`;
}
