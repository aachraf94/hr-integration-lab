import nodemailer from "nodemailer";
import { format } from "node:util";

export const smtpConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

export interface SmtpLine {
  dir: "C" | "S" | "i";
  text: string;
}

const SUBJECT = "Test SMTP depuis HR Integration Lab";

const TEXT = `Bonjour,

Cet e-mail de test a été envoyé depuis la plateforme HR Integration Lab, par le protocole SMTP.

Le dialogue entre le client et le serveur (EHLO, STARTTLS, AUTH, MAIL FROM, RCPT TO, DATA, QUIT) est affiché sur la page d'où l'envoi a été lancé.

Achraf Abdelkebir
`;

const HTML = `<div style="font-family:Segoe UI,Arial,sans-serif;color:#001C38;max-width:560px">
  <div style="background:#281B89;color:#fff;padding:14px 18px;border-radius:6px 6px 0 0;font-weight:600">HR Integration Lab</div>
  <div style="border:1px solid #e5e5ef;border-top:0;padding:18px;border-radius:0 0 6px 6px;line-height:1.5">
    <p>Bonjour,</p>
    <p>Cet e-mail de test a été envoyé depuis la plateforme <b>HR Integration Lab</b>, par le protocole <b>SMTP</b>.</p>
    <p>Le dialogue entre le client et le serveur (EHLO, STARTTLS, AUTH, MAIL FROM, RCPT TO, DATA, QUIT) est affiché sur la page d'où l'envoi a été lancé.</p>
    <p style="margin-top:22px">Achraf Abdelkebir</p>
  </div>
</div>`;

function mask(line: string) {
  return line
    .replace(/^(AUTH (?:PLAIN|LOGIN|XOAUTH2))\s+\S+/i, "$1 ******** (identifiants masqués)")
    .replace(/^(334 )\S+$/, "$1********");
}

export async function sendTestMail(to: string) {
  const lines: SmtpLine[] = [];
  const push = (entry: { tnx?: string } | undefined, message: unknown, ...args: unknown[]) => {
    const text = format(String(message ?? ""), ...args);
    if (entry?.tnx === "client") {
      for (const l of text.split(/\r?\n/)) lines.push({ dir: "C", text: mask(l) });
    } else if (entry?.tnx === "server") {
      for (const l of text.split(/\r?\n/)) lines.push({ dir: "S", text: mask(l) });
    } else if (/secure|connection established|connected to/i.test(text)) {
      lines.push({ dir: "i", text });
    }
  };
  const logger = { trace: push, debug: push, info: push, warn: push, error: push, fatal: push };

  const port = Number(process.env.SMTP_PORT || 587);
  // Pool d'une connexion : une fois inactive (50 ms), elle se termine proprement par QUIT / 221.
  const transporter = nodemailer.createTransport({
    pool: true,
    maxConnections: 1,
    idleTimeout: 50,
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    name: "hr-integration-lab",
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASS! },
    logger: logger as never,
    debug: true,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
  });

  try {
    const info = await transporter.sendMail({
      from: { name: "HR Integration Lab", address: process.env.SMTP_USER! },
      to,
      subject: SUBJECT,
      text: TEXT,
      html: HTML,
    });
    // La session se termine par QUIT / 221 juste après l'acceptation du message : on l'attend brièvement.
    for (let i = 0; i < 20 && !lines.some((l) => l.dir === "S" && l.text.startsWith("221")); i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return { ok: true as const, messageId: info.messageId, response: info.response, lines: annotate(lines) };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : "Échec de l'envoi", lines: annotate(lines) };
  } finally {
    transporter.close();
  }
}

// Ajoute deux repères lisibles : le pipelining et le contenu transmis après « 354 ».
function annotate(lines: SmtpLine[]): SmtpLine[] {
  const out: SmtpLine[] = [];
  let pipelined = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!pipelined && l.dir === "C" && l.text.startsWith("MAIL FROM") && lines[i + 1]?.dir === "C") {
      out.push({ dir: "i", text: "Le serveur accepte le PIPELINING : MAIL FROM, RCPT TO et DATA partent ensemble, les réponses suivent dans le même ordre." });
      pipelined = true;
    }
    out.push(l);
    if (l.dir === "S" && l.text.startsWith("354")) {
      out.push({ dir: "C", text: "(contenu du message : en-têtes From, To, Subject, Date, MIME... puis le corps texte et HTML)" });
      out.push({ dir: "C", text: "." });
    }
  }
  return out;
}
