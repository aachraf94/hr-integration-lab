import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { seedEmployees, type Employee, type Status } from "./data";

// Stockage : Postgres (Neon) si DATABASE_URL est défini, sinon mémoire (développement local).

export interface ReceivedEvent {
  eventId: string;
  eventType: string;
  employeeId: string;
  signatureValid: boolean;
  receivedAt: string;
  payload: unknown;
}

type Sql = ReturnType<typeof neon>;

const g = globalThis as unknown as {
  __hrMem?: { employees: Employee[]; received: ReceivedEvent[]; smtp: { ipHash: string; at: number }[] };
  __hrReady?: Promise<void>;
};

function mem() {
  if (!g.__hrMem) {
    g.__hrMem = { employees: structuredClone(seedEmployees), received: [], smtp: [] };
  }
  return g.__hrMem;
}

export const usesDatabase = () => Boolean(process.env.DATABASE_URL);

async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const sql: Sql = neon(process.env.DATABASE_URL!);
  if (!g.__hrReady) g.__hrReady = init(sql);
  await g.__hrReady;
  return (await sql.query(text, params)) as T[];
}

async function init(sql: Sql) {
  await sql.query(`CREATE TABLE IF NOT EXISTS employees (
    employee_id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    job_title TEXT NOT NULL,
    department_id TEXT NOT NULL,
    location TEXT NOT NULL,
    contract_type TEXT NOT NULL,
    hire_date TEXT NOT NULL,
    manager_id TEXT,
    status TEXT NOT NULL,
    termination_date TEXT
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS webhook_received (
    id SERIAL PRIMARY KEY,
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    signature_valid BOOLEAN NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    payload JSONB
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS smtp_log (
    id SERIAL PRIMARY KEY,
    ip_hash TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  const [{ n }] = (await sql.query(`SELECT count(*)::int AS n FROM employees`)) as { n: number }[];
  if (n === 0) await insertSeed(sql);
}

async function insertSeed(sql: Sql) {
  const params: unknown[] = [];
  const values = seedEmployees.map((e, i) => {
    params.push(
      e.employeeId, e.firstName, e.lastName, e.email, e.jobTitle, e.departmentId,
      e.location, e.contractType, e.hireDate, e.managerId, e.status, e.terminationDate,
    );
    const b = i * 12;
    return `(${Array.from({ length: 12 }, (_, k) => `$${b + k + 1}`).join(",")})`;
  });
  await sql.query(
    `INSERT INTO employees (employee_id, first_name, last_name, email, job_title, department_id, location,
      contract_type, hire_date, manager_id, status, termination_date)
     VALUES ${values.join(",")} ON CONFLICT (employee_id) DO NOTHING`,
    params,
  );
}

function toEmployee(r: Record<string, unknown>): Employee {
  return {
    employeeId: r.employee_id as string,
    firstName: r.first_name as string,
    lastName: r.last_name as string,
    email: r.email as string,
    jobTitle: r.job_title as string,
    departmentId: r.department_id as string,
    location: r.location as string,
    contractType: r.contract_type as Employee["contractType"],
    hireDate: r.hire_date as string,
    managerId: (r.manager_id as string) ?? null,
    status: r.status as Status,
    terminationDate: (r.termination_date as string) ?? null,
  };
}

// ---------------------------------------------------------------- Employés

export async function listEmployees(): Promise<Employee[]> {
  if (!usesDatabase()) return structuredClone(mem().employees);
  return (await q(`SELECT * FROM employees ORDER BY employee_id`)).map(toEmployee);
}

export async function getEmployee(id: string): Promise<Employee | null> {
  if (!usesDatabase()) return structuredClone(mem().employees.find((e) => e.employeeId === id) ?? null);
  const rows = await q(`SELECT * FROM employees WHERE employee_id = $1`, [id]);
  return rows[0] ? toEmployee(rows[0]) : null;
}

export async function updateEmployeeStatus(
  id: string,
  status: Status,
  dates: { hireDate?: string; terminationDate: string | null },
): Promise<Employee | null> {
  if (!usesDatabase()) {
    const e = mem().employees.find((x) => x.employeeId === id);
    if (!e) return null;
    e.status = status;
    if (dates.hireDate) e.hireDate = dates.hireDate;
    e.terminationDate = dates.terminationDate;
    return structuredClone(e);
  }
  const rows = await q(
    `UPDATE employees SET status = $2, hire_date = COALESCE($3, hire_date), termination_date = $4
     WHERE employee_id = $1 RETURNING *`,
    [id, status, dates.hireDate ?? null, dates.terminationDate],
  );
  return rows[0] ? toEmployee(rows[0]) : null;
}

export async function resetData() {
  if (!usesDatabase()) {
    const m = mem();
    m.employees = structuredClone(seedEmployees);
    m.received = [];
    return;
  }
  const sql: Sql = neon(process.env.DATABASE_URL!);
  await q(`DELETE FROM employees`);
  await q(`DELETE FROM webhook_received`);
  await insertSeed(sql);
}

// ---------------------------------------------------------------- Webhooks reçus

export async function saveReceived(ev: Omit<ReceivedEvent, "receivedAt">) {
  if (!usesDatabase()) {
    const m = mem();
    m.received.unshift({ ...ev, receivedAt: new Date().toISOString() });
    m.received = m.received.slice(0, 50);
    return;
  }
  await q(
    `INSERT INTO webhook_received (event_id, event_type, employee_id, signature_valid, payload)
     VALUES ($1, $2, $3, $4, $5)`,
    [ev.eventId, ev.eventType, ev.employeeId, ev.signatureValid, JSON.stringify(ev.payload)],
  );
  await q(`DELETE FROM webhook_received WHERE id NOT IN (SELECT id FROM webhook_received ORDER BY id DESC LIMIT 200)`);
}

export async function listReceived(limit = 15): Promise<ReceivedEvent[]> {
  if (!usesDatabase()) return mem().received.slice(0, limit);
  const rows = await q(`SELECT * FROM webhook_received ORDER BY id DESC LIMIT $1`, [limit]);
  return rows.map((r) => ({
    eventId: r.event_id as string,
    eventType: r.event_type as string,
    employeeId: r.employee_id as string,
    signatureValid: r.signature_valid as boolean,
    receivedAt: new Date(r.received_at as string).toISOString(),
    payload: r.payload,
  }));
}

// ---------------------------------------------------------------- Limite d'envoi SMTP

export const hashIp = (ip: string) => createHash("sha256").update(`hr-lab:${ip}`).digest("hex").slice(0, 32);

export async function smtpCounts(ipHash: string): Promise<{ ipLastHour: number; allLastDay: number }> {
  const now = Date.now();
  if (!usesDatabase()) {
    const list = mem().smtp;
    return {
      ipLastHour: list.filter((s) => s.ipHash === ipHash && now - s.at < 3_600_000).length,
      allLastDay: list.filter((s) => now - s.at < 86_400_000).length,
    };
  }
  const [r] = await q<{ ip: number; total: number }>(
    `SELECT
       count(*) FILTER (WHERE ip_hash = $1 AND sent_at > now() - interval '1 hour')::int AS ip,
       count(*) FILTER (WHERE sent_at > now() - interval '1 day')::int AS total
     FROM smtp_log`,
    [ipHash],
  );
  return { ipLastHour: r.ip, allLastDay: r.total };
}

export async function logSmtp(ipHash: string) {
  if (!usesDatabase()) {
    mem().smtp.push({ ipHash, at: Date.now() });
    return;
  }
  await q(`INSERT INTO smtp_log (ip_hash) VALUES ($1)`, [ipHash]);
}
