import { json } from "@/lib/http";
import { resetData } from "@/lib/store";

export const dynamic = "force-dynamic";

// Remet le jeu de données RH dans son état initial.
export async function POST() {
  await resetData();
  return json({ reset: true });
}
