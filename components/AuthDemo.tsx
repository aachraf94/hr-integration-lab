"use client";

import { useState } from "react";
import HttpConsole, { CodeBlock } from "./HttpConsole";
import { Tabs, Note } from "./ui";

const DEMO = {
  username: "demo",
  password: "demo2026",
  apiKey: "hrlab_demo_key_2026",
  clientId: "hr-integration-client",
  clientSecret: "hr-integration-secret",
};

function decodeJwt(token: string) {
  try {
    const [h, p] = token.split(".");
    const dec = (s: string) => JSON.stringify(JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/"))), null, 2);
    return { header: dec(h), payload: dec(p) };
  } catch {
    return null;
  }
}

function JwtView({ token }: { token: string }) {
  const d = decodeJwt(token);
  if (!d) return null;
  const [h, p, s] = token.split(".");
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-clap">Le jeton décodé (en-tête . contenu . signature)</p>
      <div className="code break-all rounded bg-slate-50 p-3">
        <span className="text-red-600">{h}</span>.<span className="text-clap">{p}</span>.<span className="text-emerald-700">{s}</span>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <CodeBlock max="max-h-48">{d.header}</CodeBlock>
        <CodeBlock max="max-h-48">{d.payload}</CodeBlock>
      </div>
    </div>
  );
}

const SECURE = "/api/secure/employees";

export default function AuthDemo() {
  const [jwt, setJwt] = useState("");
  const [oauth, setOauth] = useState("");
  const basic = btoa(`${DEMO.username}:${DEMO.password}`);

  return (
    <Tabs
      tabs={[
        {
          key: "none",
          label: "Sans authentification",
          content: (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">La ressource <code className="font-mono">{SECURE}</code> est protégée : sans identifiants, le serveur répond <b>401 Unauthorized</b> et indique les schémas acceptés dans l&apos;en-tête <code className="font-mono">WWW-Authenticate</code>.</p>
              <HttpConsole method="GET" url={SECURE} label="Appeler" />
            </div>
          ),
        },
        {
          key: "basic",
          label: "Basic",
          content: (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">Identifiant et mot de passe encodés en <b>base64</b> (<code className="font-mono">demo:demo2026</code>), envoyés à <b>chaque appel</b>. Le base64 n&apos;est pas un chiffrement : HTTPS est obligatoire.</p>
              <HttpConsole method="GET" url={SECURE} headers={{ Authorization: `Basic ${basic}` }} label="Appeler" />
            </div>
          ),
        },
        {
          key: "apikey",
          label: "Clé d'API",
          content: (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">Une clé fixe, propre à une <b>application</b> (pas à un utilisateur), envoyée dans un en-tête. Simple, mais sans expiration : il faut pouvoir la révoquer.</p>
              <HttpConsole method="GET" url={SECURE} headers={{ "X-API-Key": DEMO.apiKey }} label="Appeler" />
            </div>
          ),
        },
        {
          key: "jwt",
          label: "Bearer JWT",
          content: (
            <div className="space-y-4">
              <p className="text-sm text-slate-700">On se connecte une fois, le serveur renvoie un <b>jeton signé</b> (JWT) qui expire au bout de 15 minutes. Les appels suivants envoient <code className="font-mono">Authorization: Bearer &lt;jeton&gt;</code> ; le serveur vérifie la signature sans garder de session.</p>
              <HttpConsole
                title="Étape 1 : obtenir le jeton"
                method="POST"
                url="/api/auth/login"
                headers={{ "Content-Type": "application/json" }}
                body={JSON.stringify({ username: DEMO.username, password: DEMO.password }, null, 2)}
                editableBody
                label="Se connecter"
                onResult={(r) => setJwt((r.data as { token?: string })?.token ?? "")}
              />
              {jwt && <JwtView token={jwt} />}
              <HttpConsole
                title="Étape 2 : appeler l'API avec le jeton"
                method="GET"
                url={SECURE}
                headers={{ Authorization: `Bearer ${jwt || "<lancez l'étape 1>"}` }}
                label="Appeler"
                disabled={!jwt}
              />
            </div>
          ),
        },
        {
          key: "oauth",
          label: "OAuth 2.0",
          content: (
            <div className="space-y-4">
              <p className="text-sm text-slate-700">Un <b>serveur d&apos;autorisation</b> délivre un jeton d&apos;accès limité (scope, durée). Ici, le flux <b>client credentials</b>, utilisé entre deux applications sans utilisateur : c&apos;est le cas typique d&apos;une interface.</p>
              <HttpConsole
                title="Étape 1 : demander un jeton d'accès"
                method="POST"
                url="/api/oauth/token"
                headers={{ "Content-Type": "application/x-www-form-urlencoded" }}
                body={`grant_type=client_credentials&client_id=${DEMO.clientId}&client_secret=${DEMO.clientSecret}&scope=employees.read`}
                editableBody
                label="Demander"
                onResult={(r) => setOauth((r.data as { access_token?: string })?.access_token ?? "")}
              />
              <HttpConsole
                title="Étape 2 : appeler l'API avec le jeton d'accès"
                method="GET"
                url={SECURE}
                headers={{ Authorization: `Bearer ${oauth || "<lancez l'étape 1>"}` }}
                label="Appeler"
                disabled={!oauth}
              />
              <Note>
                <b>Dans SAP SuccessFactors :</b> les API OData utilisent OAuth 2.0 avec une <b>assertion SAML</b> (SAML Bearer) : l&apos;application cliente signe l&apos;assertion avec son certificat X.509 et l&apos;échange contre un jeton d&apos;accès.
              </Note>
            </div>
          ),
        },
      ]}
    />
  );
}
