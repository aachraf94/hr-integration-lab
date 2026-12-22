import Image from "next/image";
import DataSection from "@/components/DataSection";
import AuthDemo from "@/components/AuthDemo";
import ExchangeDemo from "@/components/ExchangeDemo";
import ODataDemo from "@/components/ODataDemo";
import WebhookDemo from "@/components/WebhookDemo";
import RabbitDemo from "@/components/RabbitDemo";
import SmtpDemo from "@/components/SmtpDemo";
import WelcomeNotice from "@/components/WelcomeNotice";
import { Section, Badge } from "@/components/ui";
import { usesDatabase } from "@/lib/store";
import { rabbitConfigured } from "@/lib/rabbit";
import { smtpConfigured } from "@/lib/smtp";

export const dynamic = "force-dynamic";

const NAV = [
  ["donnees", "Données RH"],
  ["auth", "Authentification"],
  ["rest-soap", "REST et SOAP"],
  ["odata", "OData"],
  ["webhook", "Webhook"],
  ["rabbitmq", "RabbitMQ"],
  ["smtp", "SMTP"],
];

export default function Home() {
  const db = usesDatabase();
  const mq = rabbitConfigured();
  const mail = smtpConfigured();

  return (
    <>
      <WelcomeNotice />
      <header className="sticky top-0 z-20 bg-clap shadow-md">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-2.5 sm:px-6">
          <a href="#top" className="flex items-center gap-3">
            <Image src="/clap-logo-blanc.png" alt="CLAP Partners" width={84} height={48} className="h-11 w-auto" priority />
            <span className="hidden border-l border-white/30 pl-3 text-sm font-semibold text-white sm:inline">HR Integration Lab</span>
          </a>
          <nav className="ml-auto hidden gap-1 lg:flex">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded px-2.5 py-1.5 text-sm text-white/85 hover:bg-white/10 hover:text-white">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main id="top">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-accent">Stage Consultant(e) Interfaces / Data Migration</p>
            <h1 className="mt-2 text-4xl font-bold text-clap">HR Integration Lab</h1>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-700">
              Plateforme réalisée à la suite de notre entretien technique du 14 décembre 2026. Elle reprend les notions
              d&apos;intégration abordées, sur un jeu de données RH fictif : chaque API se teste directement depuis la page.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge ok={db}>Base Postgres {db ? "connectée" : "en mémoire"}</Badge>
              <Badge ok={mq}>RabbitMQ {mq ? "connecté" : "non configuré"}</Badge>
              <Badge ok={mail}>SMTP {mail ? "configuré" : "non configuré"}</Badge>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {NAV.slice(1).map(([id, label], i) => (
                <a key={id} href={`#${id}`} className="group rounded-lg border border-slate-200 p-3 transition hover:border-clap hover:shadow-sm">
                  <span className="font-mono text-xs font-bold text-accent">0{i + 1}</span>
                  <span className="mt-1 block text-sm font-semibold text-clap">{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <Section
          id="donnees"
          n="0"
          title="Le jeu de données RH"
          intro={<>24 salariés fictifs répartis dans 6 départements, inspirés des objets d&apos;un SIRH (salarié, poste, département, contrat, dates d&apos;entrée et de sortie). Les mêmes données sont exposées par toutes les API de la page.</>}
        >
          <DataSection />
        </Section>

        <div className="bg-white">
          <Section
            id="auth"
            n="1"
            title="Authentification des API"
            intro={<>Avant de répondre, une API doit savoir <b>qui</b> l&apos;appelle. Les quatre méthodes ci-dessous protègent la même ressource ; testez-les, puis comparez les en-têtes envoyés.</>}
          >
            <AuthDemo />
          </Section>
        </div>

        <Section
          id="rest-soap"
          n="2"
          title="REST et SOAP"
          intro={<>Deux façons d&apos;exposer un service web. <b>REST</b> est un style d&apos;architecture fondé sur les ressources et les verbes HTTP ; <b>SOAP</b> est un protocole qui encadre chaque échange dans une enveloppe XML décrite par un contrat <b>WSDL</b>.</>}
        >
          <ExchangeDemo />
        </Section>

        <div className="bg-white">
          <Section
            id="odata"
            n="3"
            title="OData"
            intro={<><b>OData</b> (Open Data Protocol, standard OASIS) est un protocole <b>construit sur REST</b> : il ajoute un modèle de données décrit par <code className="font-mono">$metadata</code> et un langage de requête dans l&apos;URL (<code className="font-mono">$filter</code>, <code className="font-mono">$select</code>, <code className="font-mono">$expand</code>...). Le client choisit ce qu&apos;il veut recevoir.</>}
          >
            <ODataDemo />
          </Section>
        </div>

        <Section
          id="webhook"
          n="4"
          title="Webhook"
          intro={<>Au lieu d&apos;interroger le SIRH en boucle, les systèmes tiers s&apos;abonnent : à chaque événement (embauche, départ), le serveur leur envoie <b>immédiatement</b> un POST HTTP signé. Embauchez, arrêtez, réembauchez : chaque changement envoie un vrai webhook.</>}
        >
          <WebhookDemo />
        </Section>

        <div className="bg-white">
          <Section
            id="rabbitmq"
            n="5"
            title="Échanges asynchrones : RabbitMQ et Kafka"
            intro={<>Le producteur dépose un message dans un <b>broker</b> et continue son travail ; chaque système le traite quand il est disponible. Si la paie est arrêtée, le message attend dans sa file au lieu d&apos;être perdu. Ici, un vrai broker <b>RabbitMQ</b> (hébergé sur CloudAMQP).</>}
          >
            <RabbitDemo />
          </Section>
        </div>

        <Section
          id="smtp"
          n="6"
          title="Envoi d'un e-mail : SMTP"
          intro={<><b>SMTP</b> (Simple Mail Transfer Protocol) est le protocole d&apos;<b>envoi</b> des e-mails : un dialogue texte entre client et serveur, où chaque commande reçoit un code de réponse (250 OK, 354 prêt à recevoir, 221 au revoir...). Saisissez votre adresse : l&apos;e-mail est réellement envoyé et le dialogue s&apos;affiche ligne par ligne.</>}
        >
          <SmtpDemo configured={mail} />
        </Section>
      </main>

      <footer className="bg-nuit text-sm text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 sm:px-6">
          <span>
            Réalisé par <b className="text-white">Achraf Abdelkebir</b>, MIAGE, Polytech Lyon
          </span>
          <a href="https://achraf-abdelkebir.vercel.app/" className="hover:text-accent">Portfolio</a>
          <a href="https://github.com/aachraf94/hr-integration-lab" className="hover:text-accent">Code source</a>
          <span className="w-full text-xs text-slate-400 lg:ml-auto lg:w-auto">Projet personnel. Toutes les données sont fictives.</span>
        </div>
      </footer>
    </>
  );
}
