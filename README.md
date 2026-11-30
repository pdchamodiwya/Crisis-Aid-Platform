# CrisisAid

## AI-Powered Humanitarian Crisis Management and Aid Coordination Platform

**NSBM Green University | Faculty of Computing | SE205.3 – Software Architecture | Group Coursework 2026**

CrisisAid is a web-based humanitarian coordination prototype that connects affected citizens, emergency coordinators, logistics officers, shelter administrators, volunteers, donors and partner organisations. It centralises assistance requests, supports AI-assisted triage and human review, manages limited resources, and records operational decisions for accountability.

**Repository:** https://github.com/pdchamodiwya/Crisis-Aid-Platform  
**Submission source:** `CrisisAid_Prototype_Source_Code(1).zip`  
**Environment:** Local coursework demonstration; not a production emergency response service.

## Contents

- [Features](#1-features)
- [Architecture and technologies](#2-architecture-and-technologies)
- [Installation and startup](#3-installation-and-startup)
- [Demo accounts](#4-demo-accounts)
- [Demonstration guide](#5-demonstration-guide)
- [API documentation](#6-api-documentation)
- [Database](#7-database)
- [Testing and evidence](#8-testing-and-evidence)
- [Project structure](#9-project-structure)
- [Troubleshooting](#10-troubleshooting)
- [Known limitations](#11-known-limitations)
- [Group contributions and submission](#12-group-contributions-and-submission)

## 1. Features

| Module | Capabilities present in the supplied source |
|---|---|
| Citizen portal | Email registration, login, household profile, assistance requests with category, urgency, coordinates and evidence URL, request tracking, alerts and feedback. |
| Crisis coordination | Crisis creation, request review, status transitions, operational dashboard and partner coordination. |
| AI decision support | Classification, priority scoring, confidence and rationale, duplicate detection, historical demand forecasting, anomaly screening and human approval, modification, rejection or deferral. |
| Resource and logistics | Inventory, stock movements, replenishment and adjustment, resource matching, transactional allocation, shortages, dispatch, QR delivery verification and partner requisitions/transfers. Logistics services are registered in the supplied `Program.cs`; runtime verification remains necessary. |
| Shelters | Capacity, occupancy, accessibility, suitability recommendations, allocations, check-in/check-out and supply requests. |
| Volunteers | Skill and qualification profiles, verification, availability, matching, assignment, acceptance/completion and safety check-ins. |
| Donations | Campaign creation, editing and closure; monetary/material pledges, receipt attestation, financial allocation, material intake listing, donor reports and fraud-screening code. Some finance and receipt workflows remain incomplete (see Section 11). |
| Communications | In-app inbox, mark-as-read, manual notifications in English/Sinhala/Tamil, public alerts and asynchronous SMTP email. |
| Mapping | Leaflet maps, operational layers, geocoding, reverse geocoding, routing and service coverage; labelled straight-line fallback. |
| Administration and analytics | User and role management, permission information, audit records and CSV export; unresolved requests, shelter occupancy, resource availability, AI override frequency and average response time. |

### Final development updates

The supplied source contains registered logistics endpoints, service registrations before `builder.Build()`, the redesigned client, an average response-time metric, the **Run anomaly scan** action, **Export CSV** in the audit interface and a multilingual notification sender. The response-time metric is the mean of `UpdatedAt - CreatedAt` for fulfilled/closed requests, in hours; it is a resolution-time approximation, not a measured first-response SLA.

The team also reported reverting PR #17 to resolve frontend/backend endpoint mismatches, successful local startup, verified Mailpit and inbox delivery, 50 passing backend tests, a successful frontend build and a submission code freeze. Those results should be supported with the team's actual terminal screenshots and Git history. The supplied source archive does not contain `.git` history or fresh execution evidence establishing these results independently.

## 2. Architecture and technologies

CrisisAid uses a **modular monolith** with a separate React web client, ASP.NET Core REST API and relational SQL Server database. External services are accessed through configurable integration boundaries. Critical allocation and AI approval decisions remain under human control.

```mermaid
flowchart TD
    U[Citizens and authorised staff] --> F[React / Vite client]
    F -->|REST JSON / JWT| A[ASP.NET Core API]
    A --> S[Domain services and endpoint modules]
    S --> D[(SQL Server / EF Core)]
    S --> AI[Optional AI service]
    S --> M[Mapping providers]
    D --> W[Outbox background worker]
    W --> E[SMTP / Mailpit]
    A --> D
```

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, JavaScript, CSS, Leaflet, i18next, Lucide React |
| Backend | C# / .NET 8, ASP.NET Core Minimal APIs |
| Persistence | Entity Framework Core 8, SQL Server 2022 |
| Security | JWT bearer authentication, password hashing, RBAC, rate limiting and audit logging |
| Integrations | Configurable AI HTTP endpoint, Nominatim and routing provider, SMTP, optional Google OAuth |
| Deployment | Docker Compose; optional Windows SQL Server LocalDB development |
| Testing and tools | xUnit, Swagger/OpenAPI, Postman, Git/GitHub, VS Code or Visual Studio |

Design patterns include Repository (`IRequestRepository`, `EfRequestRepository`), Dependency Injection, Strategy and Factory (resource matching), Unit of Work (EF Core), and the transactional outbox for asynchronous communication. The outbox worker polls pending messages and retries SMTP failures. It is not a distributed message broker or a guarantee of exactly-once delivery.

See `diagrams/` for the supplied architecture, use-case, class, ER, component, deployment and sequence diagrams. These documents may reflect earlier revisions; the current source is authoritative.

## 3. Installation and startup

### 3.1 Prerequisites

- Windows 10/11 or another compatible Docker host; Docker Desktop with Linux containers enabled.
- Node.js 20 or 22 and npm (for the React client).
- .NET 8 SDK for host-side builds and xUnit tests; not required to build the API using Docker alone.
- VS Code or Visual Studio, and optionally Postman and SQL Server Management Studio (SSMS).
- Internet access for first-time image/package downloads and optional external providers.

Extract the supplied ZIP, then open the **outer `Crisis-Aid-Platform` directory containing `docker-compose.yml` and `CrisisAid.sln`**. Do not accidentally run the nested `Prototype_Source_Code.zip`, which may contain an older snapshot.

### 3.2 Recommended method: Docker Desktop (Windows PowerShell)

Open Docker Desktop and confirm that the engine is running. In VS Code Terminal 1, from the project root:

```powershell
docker version
docker compose version
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
code .env
```

Generate a private JWT signing key using PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
[Convert]::ToBase64String($bytes)
```

Edit the following entries in `.env` (replace the placeholder with the generated key; retain the remaining template entries). The example passwords are **local demonstration values only**. Use the existing SQL password if reusing an already initialised database volume.

```dotenv
SA_PASSWORD=LocalDemo!ChangeThis123
JWT_KEY=REPLACE_WITH_GENERATED_KEY
DEMO_PASSWORD=CourseworkDemo!2026
DB_NAME=CrisisAid
FRONTEND_URL=http://localhost:5173
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_FROM=no-reply@crisisaid.local
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_ENABLE_SSL=false
AI_API_KEY=
AI_MODEL=
AI_ENDPOINT=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SMS_ENABLED=false
PUSH_ENABLED=false
```

`JWT_KEY` must be at least 32 UTF-8 bytes; `DEMO_PASSWORD` must be at least 12 characters. SQL Server requires a strong password. The Docker database name defaults to `CrisisAid` if `DB_NAME` is omitted. Mailpit configuration is explicitly required because the supplied `.env.example` leaves SMTP disabled.

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs api --tail 100
```

SQL Server must become healthy and the API must be running. Verify the health endpoint:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Expected: a JSON response with `service` equal to `CrisisAid` and `status` equal to `ok`. On first startup the database schema and demo records are created automatically when demo seeding is enabled.

### 3.3 Start the React frontend

Keep the backend running. Open a second terminal from the project root:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:5173**. The Vite development proxy forwards `/api` requests to `http://localhost:8080`. If port 5173 is occupied, stop the conflicting application or configure `VITE_FRONTEND_PORT` in `frontend/.env` and match the backend `FRONTEND_URL` in the root `.env`. Recreate the API if the allowed origin changes.

| Service | Address |
|---|---|
| CrisisAid web application | http://localhost:5173 |
| API health | http://localhost:8080/api/health |
| Swagger UI (Development only) | http://localhost:8080/swagger/index.html |
| Swagger JSON | http://localhost:8080/swagger/v1/swagger.json |
| Mailpit captured email | http://localhost:8025 |
| Docker SQL Server (SSMS) | `localhost,14333` |

To stop the Docker services without losing database data:

```powershell
docker compose down
```

Do **not** use `docker compose down -v` unless intentionally deleting a disposable development database after backing up required data.

### 3.4 Alternative: Windows LocalDB without Docker

Install the .NET 8 SDK and SQL Server Express LocalDB. The supplied `backend/CrisisAid.Api/appsettings.Development.json` and `Properties/launchSettings.json` configure a LocalDB development path, demonstration seeding and port 8080.

```powershell
sqllocaldb info
dotnet restore CrisisAid.sln
dotnet run --project backend/CrisisAid.Api/CrisisAid.Api.csproj --launch-profile CrisisAid.Api
```

Alternatively open `CrisisAid.sln` in Visual Studio, set `CrisisAid.Api` as the startup project, rebuild the solution and run the `CrisisAid.Api` profile using Ctrl+F5. Start the frontend separately as above. Stop the Docker API first if it is already using port 8080.

Docker and LocalDB are separate database environments; their records and IDs will differ. The root `.env` is read by Docker Compose, not automatically by `dotnet run`. For local email testing with the host-side API, start Mailpit with a host SMTP binding, then configure the API to use `localhost:1025` (the supplied Compose service exposes only Mailpit's web UI to the host).

### 3.5 Optional integrations

- **AI:** Set `AI_ENDPOINT`, `AI_MODEL` and `AI_API_KEY` to compatible provider configuration. Without them, the local heuristic decision-support fallback is available. Keep credentials private; use synthetic data for external AI requests.
- **Mapping:** The API configuration contains forward/reverse geocoding and routing URLs under `Map`. Internet access and provider availability are required for external calls. Fallback distance is not a road route.
- **Google OAuth:** Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and configure the authorised redirect URI `http://localhost:8080/api/auth/google/callback`. Email/password login works without Google credentials.
- **Email:** The recommended local configuration uses Mailpit, not live email. The current `OutboxWorker` does not apply SMTP username/password credentials; authenticated production SMTP needs additional integration work.
- **SMS and browser push:** Keep disabled. Provider scaffolding/configuration is present but the active worker and endpoints do not provide complete end-to-end delivery.

## 4. Demo accounts

On a fresh demo database, all eight seeded accounts use the value of `DEMO_PASSWORD` in Docker, or `Demo:Password` in LocalDB development configuration. The supplied default is `CourseworkDemo!2026` (local testing only).

| Role | Email | Main workspace |
|---|---|---|
| System Administrator | `admin@demo.local` | Users, roles, audit, donations, messaging |
| Emergency Coordinator | `coordinator@demo.local` | Crisis dashboard, requests, AI review, messaging |
| Logistics Manager | `logistics@demo.local` | Inventory, allocations, shortages, dispatch, partners |
| Shelter Administrator | `shelter@demo.local` | Shelters, occupancy and allocations |
| Volunteer Coordinator | `volunteerlead@demo.local` | Verification, matching, task assignments |
| Citizen | `citizen@demo.local` | Assistance requests, household, tracking and feedback |
| Volunteer | `volunteer@demo.local` | Skills, availability, assigned tasks and check-ins |
| Donor | `donor@demo.local` | Campaigns, monetary/material pledges and history |

Funding Officer, Case Manager and Partner roles exist but do not have separate seeded accounts. Use the administrator for initial donation-confirmation tests. A funding officer must have an appropriate organisation assignment for organisation-scoped operations. Do not bypass access checks. Changing the configured demo password does not reset existing seeded accounts; the seed routine skips existing users.

## 5. Demonstration guide

Prepare test records before the recording. Use separate browser profiles for different accounts or sign out between roles.

| Step | Role and action | Evidence / expected outcome |
|---|---|---|
| 1 | Citizen: open household and submit an emergency assistance request with valid coordinates and details. | Request ID, submitted status and request history. |
| 2 | Coordinator: select the request, generate AI assessment and approve or modify it. | Category, priority, confidence, rationale, reviewer and verified status. |
| 3 | Logistics officer: match resources to a verified request, reserve stock, review shortage/dispatch and QR delivery features. | Allocation record, reduced stock; rejected over-allocation. Verify extended operations individually. |
| 4 | Shelter officer: recommend and allocate an available suitable shelter. | Capacity and occupancy records; over-capacity request rejected. |
| 5 | Volunteer coordinator: verify skills and assign a task; volunteer accepts/completes it. | Task and activity records; safety check-in if applicable. |
| 6 | Donor: select an open campaign and create monetary/material pledges. Administrator: attest receipt and allocate confirmed funds. | Pledge, confirmation and allocation records. Use simulated payments only. See route warning in Section 11. |
| 7 | Administrator/coordinator: send a notification; recipient opens inbox. | In-app notification and captured email in Mailpit. |
| 8 | Coordinator: open Decision Intelligence, click Run anomaly scan, inspect results. | Persisted anomaly investigation indicators, not automatic fraud decisions. |
| 9 | Administrator: open Governance & Audit, click Export CSV; open Impact & Analytics. | Downloaded audit data and average response time, occupancy and override metrics. |
| 10 | Open map and change interface language. | Map layers and available EN/SI/TA translations. |

### Mailpit email verification

1. Start Docker using the SMTP settings in Section 3.2.
2. Sign in as `admin@demo.local`, open **Notifications**, and select a demo recipient (e.g. citizen).
3. Select English, Sinhala or Tamil, enter a title and message in the selected language, and send. This is manual multilingual composition, not automatic translation.
4. Sign in as the recipient and verify the new inbox item.
5. Open http://localhost:8025. The background worker polls approximately every ten seconds; check for the corresponding message.
6. If missing, inspect `docker compose logs api --tail 100` and the `Outbox` table. The worker marks messages `Sent`, `InAppOnly` or retries failed pending messages, with a maximum of five failed attempts. `Sent` means accepted by the local SMTP service, not guaranteed real-world delivery.

## 6. API documentation

Swagger is available when the API runs in Development. Most routes require a valid JWT. In Swagger, execute `POST /api/auth/login`, copy the token and use **Authorize** (paste the token without a second `Bearer` prefix). The known nested donation-route issue can disrupt Swagger after listing donations; see Section 11.

Postman files are provided in `postman/`. Import `CrisisAid.postman_collection.json` and `CrisisAid.postman_environment.json`, select the environment and set `baseUrl` to `http://localhost:8080` (the bundled collection includes `/api` in request paths). Set the local password, run login and use `Authorization: Bearer <token>` on protected requests. Obtain actual GUIDs from GET endpoints rather than copying sample IDs. The supplied collection may not cover all later features.

Selected source-defined endpoints (all paths below include `/api`):

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Anonymous health check |
| POST | `/api/auth/register`, `/api/auth/login` | Account registration and JWT login |
| GET | `/api/me` | Current user |
| GET / POST | `/api/crises`, `/api/requests` | Crisis and assistance request records |
| POST | `/api/requests/{id}/assess`, `/api/requests/{id}/review` | AI assessment and human review |
| PATCH | `/api/requests/{id}/status` | Controlled status transition |
| GET | `/api/requests/{id}/resource-matches` | Candidate resources |
| GET / POST | `/api/resources` | Inventory |
| POST | `/api/resources/allocate`, `/api/resources/{id}/replenish` | Reserve and replenish stock |
| GET / POST | `/api/resources/shortages/analysis` (GET), `/api/resources/shortages/plan` (POST) | Shortage analysis and planning |
| GET | `/api/dispatches`, `/api/dispatches/{id}/qr` | Dispatches and QR verification data |
| GET / POST | `/api/partners/requests`, `/api/partners/transfers` | Partner coordination |
| POST | `/api/shelters/recommendations`, `/api/shelters/allocate` | Shelter suitability and allocation |
| POST | `/api/volunteers/matches`, `/api/volunteers/tasks` | Volunteer matching and assignment |
| GET / POST | `/api/campaigns`, `/api/donations` | Campaigns and monetary donations |
| POST | `/api/donations/material`, `/api/donations/{id}/confirm` | Material pledge and confirmation |
| GET / POST | `/api/donation-allocations` | Financial allocation |
| GET | `/api/campaigns/{id}/summary`, `/api/donations/report/me` | Financial reporting |
| GET / POST | `/api/notifications` (GET), `/api/notifications/send` (POST) | Inbox and queued message |
| GET | `/api/insights/forecast`, `/api/insights/anomalies` | Forecast and anomaly records |
| POST | `/api/insights/anomalies/scan` | Trigger persisted anomaly scan |
| GET | `/api/map/geocode`, `/api/map/reverse-geocode`, `/api/map/route`, `/api/map/coverage` | Location operations |
| GET | `/api/dashboard`, `/api/audit`, `/api/users`, `/api/roles` | Analytics and administration |
| PATCH | `/api/users/{id}/role` | Administrator role assignment |

Example health and authentication smoke test (PowerShell, fresh default demo database):

```powershell
Invoke-RestMethod http://localhost:8080/api/health
$login = Invoke-RestMethod -Method Post `
  -Uri http://localhost:8080/api/auth/login `
  -ContentType 'application/json' `
  -Body (@{email='donor@demo.local'; password='CourseworkDemo!2026'} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($login.token)"}
Invoke-RestMethod http://localhost:8080/api/campaigns -Headers $headers
```

Use the configured password if changed. Do not publish the token. Common API responses include 200 OK, 201 Created, 202 Accepted, 204 No Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict and 429 Too Many Requests. Exact status codes depend on the endpoint.

## 7. Database

The API uses `AidDbContext` and SQL Server. Startup calls `EnsureCreatedAsync`, additive schema scripts and demo seeding. No manual database import is required for a fresh demo. This is a prototype bootstrap strategy, not a complete EF migration history.

Main entity groups: users, organisations, roles/permissions; crises, service areas, assistance requests and histories; AI recommendations and anomaly investigations; resources, stock movements, allocations, dispatches and partner transfers; shelters and stays; volunteers and tasks; campaigns, donations, material items and allocations; notifications, outbox and audit events.

For Docker, connect SSMS to `localhost,14333`, SQL Server Authentication, username `sa` and the local `SA_PASSWORD`. Select the configured `DB_NAME`. LocalDB users connect to their configured LocalDB instance using Windows Authentication.

Example read-only verification queries:

```sql
SELECT TOP (10) Id, Category, Status, CreatedAt FROM Requests ORDER BY CreatedAt DESC;
SELECT TOP (10) Id, Kind, Amount, Currency, Status FROM Donations ORDER BY At DESC;
SELECT TOP (20) EventKey, Status, Attempts FROM Outbox ORDER BY CreatedAt DESC;
SELECT TOP (20) EntityType, EventType, At FROM Audits ORDER BY At DESC;
```

Additional queries and optional analytics SQL are in `database/`. Use synthetic data and redact personal information from screenshots.

## 8. Testing and evidence

### Backend and frontend build

From the project root using the .NET SDK:

```powershell
dotnet restore CrisisAid.sln
dotnet build CrisisAid.sln
dotnet test backend/CrisisAid.Tests/CrisisAid.Tests.csproj --logger 'console;verbosity=normal'
```

In a separate terminal:

```powershell
cd frontend
npm.cmd ci
npm.cmd run build
```

The frontend output is generated in `frontend/dist/`. Use the Vite development server for the documented local demo; a production static host needs a correct API reverse proxy and HTTPS configuration.

### Verification record

| Check | Status / evidence |
|---|---|
| Backend xUnit | Team reported 50 passed, zero failed; rerun to confirm this exact ZIP. |
| Frontend build | Team reported successful `npm run build`; rerun after `npm ci`. |
| Docker/local startup | Team reported verified; confirm health response locally. |
| Mailpit and in-app delivery | Team reported successful live demonstration; capture inbox and email screenshots. |
| API/UAT, concurrency and external providers | Verify individually using Swagger/Postman and the demonstration guide. |

The source contains xUnit tests for AI classification, scoring, duplicate detection, forecasts, logistics, shelter recommendations and triage. `DonationTests.cs`, `NotificationTests.cs` and `ReceiptTests.cs` are empty in this archive; the reported 50 passes do not establish coverage of these workflows. The archive includes an older static precheck report, not evidence of a fresh full runtime test. No build or live test was independently executed during this README preparation.

Negative tests should include invalid input, no JWT, wrong role, insufficient stock, shelter over-capacity, duplicate donation transaction references and invalid confirmation quantities. Record actual outcomes. Check Swagger both before and after listing donations. Save screenshots in `docs/evidence/` and use `docs/TEST_PLAN.md` for additional scenarios; avoid including secrets.

## 9. Project structure

```text
Crisis-Aid-Platform/
├── CrisisAid.sln
├── README.md
├── .env.example
├── docker-compose.yml
├── backend/
│   ├── CrisisAid.Api/
│   │   ├── Program.cs
│   │   ├── Contracts/
│   │   ├── Data/
│   │   ├── Domain/
│   │   ├── Endpoints/
│   │   ├── Services/ (AI, logistics, operations, communication)
│   │   ├── appsettings.json
│   │   └── Dockerfile
│   └── CrisisAid.Tests/
├── frontend/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── public/
│   └── src/ (pages, components, i18n, api.js, App.jsx)
├── database/ (SQL queries and documentation)
├── diagrams/ (architecture and UML)
├── postman/ (collection and environment)
├── docs/ (demo script, test plan and evidence instructions)
└── scripts/ (packaging and document utilities)
```

## 10. Troubleshooting

| Issue | Resolution |
|---|---|
| `SA_PASSWORD`, `DEMO_PASSWORD` or `JWT_KEY` missing | Create root `.env` from `.env.example`, set required values and run `docker compose config --quiet`. |
| Docker daemon / named pipe error | Start Docker Desktop and verify `docker version` reports a server. |
| SQL login failed for `sa` | Use the original password for the existing SQL volume. Do not delete shared data to fix a password mismatch. |
| API is not running | Run `docker compose ps -a` and `docker compose logs api --tail 150`. |
| Frontend `ECONNREFUSED` | Confirm the API is listening on port 8080 and Vite is running from `frontend/`. |
| npm script disabled in PowerShell | Use `npm.cmd ci` and `npm.cmd run dev`. |
| Swagger 500 / ambiguous endpoint | Read API logs and see the known donation rejection defect below. Do not hide conflicting routes with a Swagger resolver. |
| Invalid or missing database table/column | `EnsureCreated` does not upgrade every existing schema. For disposable test data only, select a fresh `DB_NAME` and recreate API; otherwise apply a reviewed schema update. |
| 401 / 403 | Log in again, use the correct role, and verify organisation membership for scoped operations. |
| Campaign ID missing | Retrieve `GET /api/campaigns` with donor JWT, use the actual open campaign `id`, not `crisisId`. |
| Email absent | Verify Mailpit is running, SMTP host is `mailpit`, port is `1025`, SSL is false and the outbox record has been processed. |
| Port already in use | Stop the conflicting host service or use a coordinated port/configuration change. |

## 11. Known limitations

The following findings refer to the actual outer source tree in the supplied archive. They should not be silently treated as fixed because the group reported successful builds.

- **Donation rejection route:** `Endpoints/DonationEndpoints.cs` defines `POST /donations/{id:guid}/reject` twice, including a mapping call inside the `GET /donations` handler. A donation listing can attempt to modify routing after startup or introduce a duplicate endpoint/Swagger conflict. The correct future fix is to remove the nested mapping while retaining the standalone rejection handler and listing query. Confirm against the final frozen revision; do not change the submission branch without review and regression testing.
- **Donation expenditure, fraud review and digital receipts:** Frontend components and database models exist, but expenditure and donation-flag API routes are absent in the supplied backend; `DonationReceiptService.cs` is empty. Do not demonstrate these as completed end-to-end features. No live payment gateway is provided.
- **Communication:** SMTP and the in-app inbox are wired. `CommunicationEndpoints.cs` is empty; SMS/push provider scaffolding is not integrated into the active outbox worker. Language selection supports manually composed multilingual content; automatic AI translation is not established. The current worker lacks a robust multi-worker claim/lease mechanism, and the manually generated event GUID does not provide idempotency for repeated submissions.
- **AI:** Predictions and anomaly flags are decision-support indicators, not proven diagnoses or fraud determinations. AI availability, accuracy and privacy must be independently evaluated. Human authorisation is essential.
- **Security/deployment:** Local HTTP, sample settings, demo accounts and exposed development ports are suitable only for a private test environment. Secure binary evidence upload is not implemented (HTTPS URL references are used). Production TLS, secret management, broader access-control review, backup, monitoring and load testing are required.
- **Scope:** IoT/hardware, offline-first synchronisation and real humanitarian deployment are outside the implemented prototype scope. Existing documentation and nested ZIP may represent earlier versions.

## 12. Group contributions and submission

The agreed six-member responsibility split is shown below; confirm actual attribution using Git history, not feature presence alone.

| Member | Responsibility |
|---|---|
| 01 | Citizen portal and emergency coordination |
| 02 | AI decision support and human governance |
| 03 | Resource, logistics and partner coordination |
| 04 | Shelter, volunteer and mapping services |
| 05 | Donation management and communication services |
| 06 | Administration, security, localisation and analytics |

For the final submission, include the report, source-code ZIP, evaluator-accessible OneDrive source link, demonstration recording link, and actual test/Git evidence. Upload the source without private `.env` files, real API keys, JWT signing secrets, tokens, `node_modules`, build output or sensitive data. Check development configuration before publishing: the supplied sample keys and passwords are for local demonstration only. Keep the original repository history for attribution.

If working from a Git checkout, capture the exact submitted revision:

```powershell
git status
git rev-parse HEAD
git log -10 --oneline
```

The group reported a submission code freeze. Preserve the tested main branch, avoid untested merges, and use the exact reviewed source revision for the report and recording. An extracted source ZIP without `.git` cannot provide Git history; capture it from the actual repository.

**Academic use:** CrisisAid was developed as a software architecture coursework prototype. It is not intended for unsupervised, real-world humanitarian decisions.
