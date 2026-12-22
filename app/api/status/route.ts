import { json } from "@/lib/http";
import { usesDatabase } from "@/lib/store";
import { rabbitConfigured } from "@/lib/rabbit";
import { smtpConfigured } from "@/lib/smtp";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ database: usesDatabase(), rabbitmq: rabbitConfigured(), smtp: smtpConfigured() });
}
