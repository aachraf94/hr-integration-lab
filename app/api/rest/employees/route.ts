import { json } from "@/lib/http";
import { listEmployees } from "@/lib/store";
import { departmentById } from "@/lib/data";

export const dynamic = "force-dynamic";

// GET /api/rest/employees?departmentId=D04&status=active
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const dep = sp.get("departmentId");
  const status = sp.get("status");
  const list = (await listEmployees())
    .filter((e) => !dep || e.departmentId === dep)
    .filter((e) => !status || e.status === status)
    .map((e) => ({ ...e, departmentName: departmentById(e.departmentId)?.name ?? null }));
  return json({ count: list.length, data: list });
}
