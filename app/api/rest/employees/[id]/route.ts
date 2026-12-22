import { json } from "@/lib/http";
import { getEmployee } from "@/lib/store";
import { departmentById } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEmployee(id);
  if (!e) return json({ error: "not_found", message: `Aucun employé avec l'identifiant ${id}` }, 404);
  return json({ ...e, departmentName: departmentById(e.departmentId)?.name ?? null });
}
