# HR Integration Lab

Plateforme de démonstration des échanges de données entre un SIRH et ses systèmes tiers, sur un jeu de données RH fictif.
Chaque notion est testable depuis la page : les requêtes et les réponses HTTP s'affichent en clair.

| Section | Ce qui est démontré |
|---|---|
| Authentification | Basic, clé d'API, Bearer JWT, OAuth 2.0 (client credentials) sur une même ressource protégée |
| REST et SOAP | Le même salarié en JSON (REST) et en XML (SOAP), avec le contrat WSDL |
| OData | `$metadata`, `$filter`, `$select`, `$expand`, `$orderby`, `$top`, `$skip`, `$count` |
| Webhook | Embauche / départ d'un salarié : POST signé HMAC-SHA256 vers un récepteur qui vérifie la signature |
| RabbitMQ | Exchange `topic`, trois files liées par routing key, publication et consommation avec ack |
| SMTP | Envoi réel d'un e-mail et affichage du dialogue EHLO, STARTTLS, AUTH, MAIL FROM, RCPT TO, DATA, QUIT |

## Stack

- Next.js (App Router) et TypeScript : pages React et routes API dans le même projet
- Tailwind CSS
- PostgreSQL (Neon), RabbitMQ (CloudAMQP), SMTP (nodemailer)
- Déploiement sur Vercel

## API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/rest/employees`, `/api/rest/employees/{id}`, `/api/rest/departments` | REST |
| POST | `/api/auth/login` | Jeton JWT (`demo` / `demo2026`) |
| POST | `/api/oauth/token` | Jeton OAuth 2.0, `grant_type=client_credentials` |
| GET | `/api/secure/employees` | Ressource protégée |
| GET / POST | `/api/soap?wsdl`, `/api/soap` | Service SOAP |
| GET | `/api/odata`, `/api/odata/$metadata`, `/api/odata/Employees`, `/api/odata/Departments` | Service OData V4 |
| POST | `/api/webhook/trigger`, `/api/webhook/receiver` | Émission et réception de webhooks |
| GET / POST | `/api/rabbitmq/status`, `/api/rabbitmq/publish`, `/api/rabbitmq/consume` | RabbitMQ |
| POST | `/api/smtp/send` | Envoi SMTP (3 par heure et par visiteur) |

## Lancer en local

```bash
npm install
cp .env.example .env.local   # facultatif : sans base, les données restent en mémoire
npm run dev
```

## Variables d'environnement

Voir `.env.example` : `DATABASE_URL`, `CLOUDAMQP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `JWT_SECRET`, `WEBHOOK_SECRET`.

---

Achraf Abdelkebir · MIAGE, Polytech Lyon · Toutes les données sont fictives.
