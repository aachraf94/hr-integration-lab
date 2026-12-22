"use client";

import { useEffect, useState } from "react";

export interface HttpResult {
  status: number;
  statusText: string;
  contentType: string;
  body: string;
  data: unknown;
  ms: number;
}

type Props = {
  method: "GET" | "POST";
  url: string;
  headers?: Record<string, string>;
  body?: string;
  editableUrl?: boolean;
  editableBody?: boolean;
  label?: string;
  title?: string;
  disabled?: boolean;
  onResult?: (r: HttpResult) => void;
};

const STATUS_TEXT: Record<number, string> = {
  200: "OK", 201: "Created", 400: "Bad Request", 401: "Unauthorized", 404: "Not Found", 405: "Method Not Allowed",
  409: "Conflict", 429: "Too Many Requests", 500: "Internal Server Error", 502: "Bad Gateway", 503: "Service Unavailable",
};

export function statusColor(s: number) {
  if (s >= 200 && s < 300) return "bg-emerald-600";
  if (s >= 400 && s < 500) return "bg-accent";
  return "bg-red-600";
}

export async function callApi(method: string, url: string, headers: Record<string, string> = {}, body?: string): Promise<HttpResult> {
  const t = performance.now();
  const res = await fetch(url, { method, headers, body: method === "GET" ? undefined : body, cache: "no-store" });
  const text = await res.text();
  const ms = Math.round(performance.now() - t);
  const contentType = res.headers.get("content-type") ?? "";
  let data: unknown = text;
  let pretty = text;
  if (contentType.includes("json")) {
    try {
      data = JSON.parse(text);
      pretty = JSON.stringify(data, null, 2);
    } catch {}
  }
  return { status: res.status, statusText: STATUS_TEXT[res.status] ?? res.statusText, contentType, body: pretty, data, ms };
}

export function CodeBlock({ children, max = "max-h-80", className = "" }: { children: React.ReactNode; max?: string; className?: string }) {
  return (
    <pre className={`code overflow-auto rounded-md bg-nuit p-3 text-slate-100 ${max} ${className}`}>{children}</pre>
  );
}

export default function HttpConsole({
  method, url, headers = {}, body = "", editableUrl, editableBody, label = "Envoyer", title, disabled, onResult,
}: Props) {
  const [u, setU] = useState(url);
  const [b, setB] = useState(body);
  const [res, setRes] = useState<HttpResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => setU(url), [url]);
  useEffect(() => setB(body), [body]);

  async function send() {
    setLoading(true);
    setErr(null);
    try {
      const r = await callApi(method, u, headers, b);
      setRes(r);
      onResult?.(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  function curl() {
    const origin = window.location.origin;
    const parts = [`curl -X ${method} "${origin}${u}"`];
    for (const [k, v] of Object.entries(headers)) parts.push(`  -H "${k}: ${v}"`);
    if (method !== "GET" && b) parts.push(`  --data '${b.replace(/'/g, "'\\''")}'`);
    navigator.clipboard.writeText(parts.join(" \\\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      {title && <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-clap">{title}</div>}
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded px-2 py-1 font-mono text-xs font-bold text-white ${method === "GET" ? "bg-clap" : "bg-accent"}`}>
            {method}
          </span>
          {editableUrl ? (
            <input
              value={u}
              onChange={(e) => setU(e.target.value)}
              className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 font-mono text-sm focus:border-clap focus:outline-none"
              spellCheck={false}
            />
          ) : (
            <code className="min-w-0 flex-1 truncate font-mono text-sm">{u}</code>
          )}
          <button
            onClick={send}
            disabled={loading || disabled}
            className="rounded bg-clap px-4 py-1.5 text-sm font-semibold text-white hover:bg-clap-dark disabled:opacity-50"
          >
            {loading ? "Envoi..." : label}
          </button>
          <button onClick={curl} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-600 hover:border-clap hover:text-clap">
            {copied ? "Copié" : "Copier en curl"}
          </button>
        </div>

        {Object.keys(headers).length > 0 && (
          <div className="code rounded bg-slate-50 px-3 py-2 text-slate-700">
            {Object.entries(headers).map(([k, v]) => (
              <div key={k}>
                <span className="font-semibold text-clap">{k}:</span> {v}
              </div>
            ))}
          </div>
        )}

        {method === "POST" && (editableBody ? (
          <textarea
            value={b}
            onChange={(e) => setB(e.target.value)}
            rows={Math.min(14, Math.max(3, b.split("\n").length))}
            className="code w-full rounded border border-slate-300 bg-slate-50 p-3 focus:border-clap focus:outline-none"
            spellCheck={false}
          />
        ) : b ? (
          <div className="code rounded bg-slate-50 px-3 py-2 text-slate-700">{b}</div>
        ) : null)}

        {err && <p className="text-sm text-red-600">{err}</p>}

        {res && (
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-600">
              <span className={`rounded px-2 py-0.5 font-mono font-bold text-white ${statusColor(res.status)}`}>
                {res.status} {res.statusText}
              </span>
              <span className="font-mono">{res.contentType.split(";")[0]}</span>
              <span>· {res.ms} ms</span>
            </div>
            <CodeBlock>{res.body}</CodeBlock>
          </div>
        )}
      </div>
    </div>
  );
}
