import { json } from "@/lib/http";
import { departments } from "@/lib/data";

export async function GET() {
  return json({ count: departments.length, data: departments });
}
