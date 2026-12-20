# Smart-City Complaint Management System

Full-stack municipal civic grievance portal for registering complaints, routing cases by state and department, tracking Service Level Agreements (SLAs), escalating overdue items automatically, and reviewing resolution performance across administrative tiers.

## Problem It Solves

Municipal grievance handling often relies on disconnected helplines or spreadsheets where complaints lack uniform tracking IDs, clear department ownership, and deadline enforcement. This system centralizes citizen intake, pins geographic coordinates for field crews, computes priority-weighted SLA deadlines at submission time, maintains an immutable audit timeline, and automatically flags unresolved overdue complaints for administrative review.

## Tech Stack

### Backend

- Java 17
- Spring Boot 3.2.5 (Web, Data JPA, Security, Validation, Actuator)
- MySQL 8 / MariaDB
- JSON Web Tokens (`jjwt` 0.12.6) with stateless `BCrypt` authentication
- Springdoc OpenAPI / Swagger UI (`2.5.0`)
- Lombok
- JUnit 5 and Mockito

### Frontend

- React 18 (plain JavaScript) and Vite 5
- Tailwind CSS v3
- React Router v6
- TanStack React Query v5 (15-second background polling when tab is visible)
- Axios
- Leaflet and `react-leaflet` (OpenStreetMap tiles)
- Recharts
- `lucide-react` and `react-hot-toast`

## Architecture Overview

```text
+-------------------------------------------------------------------+
|                     React 18 + Vite Frontend                      |
|   Public Portal | Citizen Desk | Officer Desk | Admin Operations  |
|        (Axios + JWT Bearer + 15s React Query Polling)             |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON (/api/*)
                                  v
+-------------------------------------------------------------------+
|                 Spring Boot 3.2.5 REST Controllers                |
|      JWT Filter + Role Guards (@PreAuthorize) + Global Errors     |
+---------------------------------+---------------------------------+
                                  |
         +------------------------+------------------------+
         |                                                 |
         v                                                 v
+-------------------------+               +-------------------------+
|      Service Layer      |               | SlaEscalationScheduler  |
| Auth, Complaint, Admin, |               | (Fixed-delay cron loop  |
| Dashboard, FileStorage, |               |  -> SlaEscalationService|
| AccessGuard             |               |  in batches of 100)     |
+------------+------------+               +------------+------------+
             |                                         |
             +--------------------+--------------------+
                                  | Spring Data JPA + Specifications
                                  v
+-------------------------------------------------------------------+
|                         MySQL 8 / MariaDB                         |
| states, departments, categories, users, complaints, status_history|
|             (and local /uploads image attachment dir)             |
+-------------------------------------------------------------------+
```

## Features by Role

### Public (Unauthenticated)

- Portal overview and tracking ID search (`SC-YYYY-NNNNNN`) with timeline visibility and no personal citizen details exposed.
- Citizen registration with Indian state/UT selection and client/server validation.

### Citizen (`CITIZEN`)

- Dashboard with summary counters (`Total`, `Open`, `In progress`, `Resolved`), active complaint steppers, SLA remaining chips, and live recent activity feed.
- Register complaints with category selection (showing assigned department and SLA hours), priority selector, interactive Leaflet pin map with browser geolocation, and JPG/PNG photo upload (max 2 MB).
- View paginated complaint history, filter by status or keyword, inspect status history timelines, submit 1-5 star feedback after resolution, and reopen resolved complaints within 7 days.

### Field Officer (`OFFICER`)

- Task dashboard with workload metrics (`Assigned`, `In progress`, `Resolved`, `Overdue`) and top urgent open tasks sorted by earliest SLA deadline.
- Filterable task list (`All`, `Assigned`, `In progress`, `Escalated`, `Resolved`) with amber highlighting on escalated rows.
- Complaint detail view with map coordinates, Google Maps deep link, `Start work` action (`IN_PROGRESS`), and `Mark as resolved` modal requiring resolution remarks.

### State Admin (`STATE_ADMIN`)

- State-scoped operations dashboard with 30-day created vs. resolved trend chart, status donut chart, priority bar chart, department stacked bar chart, and top escalated complaints.
- Server-paginated, URL-synced complaint filter console (keyword, status, priority, category, department, escalated/overdue toggles, date range).
- Assign or reassign complaints to active officers matching the complaint's department and state.
- Escalation queue sorted by level and overdue duration, plus sortable officer workload and resolution-rate metrics.

### Super Admin (`SUPER_ADMIN`)

- Cross-state visibility across all dashboards, complaints, escalations, and officer performance metrics with an interactive state filter.
- Dedicated `Manage` console to create, edit, and delete departments and categories (blocking deletion with `409 Conflict` when complaints reference them).
- Provision `OFFICER` and `STATE_ADMIN` accounts, search/filter all users, enable or disable accounts, and manually trigger an SLA escalation pass.

## Role Permissions

| Role | Capabilities | State Scope |
| :--- | :--- | :--- |
| `CITIZEN` | Register, submit complaints, upload complaint image, view own complaints, reopen within 7 days, submit feedback, view personal summary | Own state chosen at registration |
| `OFFICER` | View assigned complaints, transition assigned complaints (`IN_PROGRESS`, `RESOLVED`), view personal summary | Assigned state and department |
| `STATE_ADMIN` | View state complaints and escalated queue, assign officers, view dashboard stats, officer performance, and state officers | Restricted to own assigned state |
| `SUPER_ADMIN` | All `STATE_ADMIN` actions across states, manage departments/categories/users, enable or disable accounts, trigger SLA escalation | All states |

## How Department Routing Works

1. Every complaint category belongs to one municipal department (`Water`, `Roads`, `Electricity`, or `Sanitation`) and carries a baseline `slaHours` value.
2. When a citizen selects a category, the UI and backend automatically resolve its parent department; citizens never have to guess which municipal department owns an issue.
3. The complaint is also tagged with the citizen's registered `State`.
4. When a `STATE_ADMIN` or `SUPER_ADMIN` opens the assignment modal for a complaint, `GET /api/officers` filters active `OFFICER` accounts by both the complaint's state and department and displays each officer's current open workload count. `AccessGuard` enforces that state admins and officers cannot read or act on complaints outside their authorized scope.

## How SLA Escalation Works

1. **Deadline calculation on submission:** `slaDeadline = createdAt + round(category.slaHours * multiplier)`:
   - `LOW`: `1.0x`
   - `MEDIUM`: `1.0x`
   - `HIGH`: `0.75x`
   - `CRITICAL`: `0.50x`
2. **Scheduled evaluation:** `SlaEscalationScheduler` runs every `app.sla.check-interval-ms` (default `60000` ms) when `app.sla.enabled=true` and invokes `SlaEscalationService.escalateOverdueComplaints()`.
3. **Batch processing:** A single query fetches candidates where `slaDeadline < now` and `status != RESOLVED`, and processes them in `REQUIRES_NEW` transactional batches of 100.
4. **Escalation levels and thresholds:**
   - **Level 1:** overdue by `0` to `24` hours (`<= 24h`)
   - **Level 2:** overdue by more than `24` hours (`> 24h` and `<= 72h`)
   - **Level 3:** overdue by more than `72` hours (`> 72h`)
5. **Idempotency & status preservation:** Escalation never alters the complaint's operational `status` or `assignedOfficer`; it sets `escalated = true`, raises `escalationLevel` only when the newly computed level exceeds the current level, and inserts a `ComplaintStatusHistory` row with `changedBy = null` (rendered as `System` on timelines). Re-running the job never produces duplicate history rows for the same level.
6. **Reopen reset:** Reopening a resolved complaint (within 7 days) recalculates `slaDeadline = now + category.slaHours` and resets `escalationLevel = 0` and `escalated = false`.

## Local Setup

### Prerequisites

- JDK 17+
- Maven 3.9+
- Node.js 20+ and npm
- MySQL 8+ or MariaDB (or Docker / Docker Compose)

### Option 1: Without Docker

1. Start MySQL locally and ensure it accepts connections on port `3306` (or pass a custom `DB_URL` if using another port such as `3307`).
2. Start the backend (`dev` profile is active by default):

```powershell
# Optional overrides for local MySQL
$env:DB_URL="jdbc:mysql://localhost:3306/smartcity_complaints?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"

mvn spring-boot:run
```

3. Start the frontend in a separate terminal:

```powershell
cd frontend
cp .env.example .env
npm install
npm run dev
```

4. Access the application:
   - Frontend: `http://localhost:5173`
   - Backend API / Swagger UI: `http://localhost:8080/swagger-ui/index.html`
   - Health check: `http://localhost:8080/actuator/health`

### Option 2: With Docker Compose (MySQL + Backend)

1. Copy `.env.example` to `.env` in the repository root and set strong values for `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
   - When starting against a fresh empty MySQL volume with `SPRING_PROFILES_ACTIVE=prod`, set `JPA_DDL_AUTO=update` in `.env` for the first startup so Hibernate creates the tables, then switch `JPA_DDL_AUTO=validate` for subsequent runs.
2. Start MySQL and the backend:

```bash
docker compose up -d --build
```

3. Build and run the frontend container separately (or run `npm run dev` in `frontend/`):

```bash
docker build -t smartcity-frontend --build-arg VITE_API_BASE_URL=http://localhost:8080/api ./frontend
docker run -d -p 5173:80 smartcity-frontend
```

## Environment Variables

### Backend (`.env.example`)

| Variable | Description | Dev Default | Required in `prod` |
| :--- | :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Active Spring profile (`dev` or `prod`) | `dev` | Recommended (`prod`) |
| `SERVER_PORT` | Host port mapped by Docker Compose | `8080` | No |
| `DB_NAME` | Database name for Docker Compose MySQL | `smartcity_complaints` | No |
| `DB_URL` | JDBC connection URL | `jdbc:mysql://localhost:3306/...` | Yes |
| `DB_USERNAME` | Database username | `root` | Yes |
| `DB_PASSWORD` | Database password | *(empty)* | Yes |
| `DB_ROOT_PASSWORD` | MySQL root password for Docker Compose | *(unset)* | Compose only |
| `JWT_SECRET` | HMAC signing key (min 32 characters) | Local dev secret | Yes |
| `JWT_EXPIRATION_MS` | JWT validity duration in milliseconds | `86400000` | No (`86400000`) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` | Recommended |
| `UPLOAD_DIR` | Local directory for complaint images | `uploads` | No (`uploads`) |
| `ADMIN_EMAIL` | Bootstrap `SUPER_ADMIN` email | `superadmin@demo.com` | Yes |
| `ADMIN_PASSWORD` | Bootstrap `SUPER_ADMIN` password | `Password@123` | Yes |
| `APP_SEED_DEMO` | Seed demo users and 35 sample complaints (`app.seed.demo`) | `true` | No (`false`) |
| `JPA_DDL_AUTO` | Hibernate schema mode (`update` / `validate`) | `update` | No (`validate`) |
| `JPA_SHOW_SQL` | Enable Hibernate SQL logging (`dev` only) | `false` | Always `false` |
| `SLA_CHECK_ENABLED` | Enable scheduled SLA escalation job | `true` | No (`true`) |
| `SLA_CHECK_INTERVAL_MS` | Delay between SLA checks in milliseconds | `60000` | No (`60000`) |

### Frontend (`frontend/.env.example`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for backend REST requests | `http://localhost:8080/api` |

## Demo Credentials (Demo Seeding Only)

When `APP_SEED_DEMO=true` (enabled by default in `dev`, disabled by default in `prod`) and the `complaints` table is empty, `DemoDataSeeder` creates demo accounts and 35 realistic complaints across Maharashtra, Karnataka, and Delhi. All demo accounts are for local testing only:

| Role | Email | Password | Scope |
| :--- | :--- | :--- | :--- |
| `SUPER_ADMIN` | `superadmin@demo.com` (or `ADMIN_EMAIL`) | `Password@123` (or `ADMIN_PASSWORD`) | All states |
| `STATE_ADMIN` | `stateadmin@demo.com` | `Password@123` | Maharashtra |
| `OFFICER` | `officer@demo.com` | `Password@123` | Maharashtra, Water |
| `CITIZEN` | `citizen@demo.com` | `Password@123` | Maharashtra |

Additional demo citizens (`rohan.patil@demo.com`, `priya.nair@demo.com`, `amit.verma@demo.com`) and state department officers (`<dept>.<mh|ka|dl>.<1|2>@demo.com`) are also seeded when `APP_SEED_DEMO=true`. Set `APP_SEED_DEMO=false` in production so only reference data (36 states/UTs, 4 departments, 8 categories) and the configured `SUPER_ADMIN` are inserted.

## API Overview

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /actuator/health` | Public | Application liveness status (details hidden) |
| Auth | `POST /api/auth/register` | Public | Register a citizen account |
| Auth | `POST /api/auth/login` | Public | Authenticate and receive JWT |
| Auth | `GET /api/auth/me` | Authenticated | Current user profile |
| Lookup | `GET /api/states` | Public | List Indian states and union territories |
| Lookup | `GET /api/departments` | Authenticated | List municipal departments |
| Lookup | `GET /api/categories` | Authenticated | List categories with department and SLA hours |
| Lookup | `GET /api/officers` | `STATE_ADMIN`, `SUPER_ADMIN` | List active officers with open complaint counts |
| Complaints | `POST /api/complaints` | `CITIZEN` | Register a new complaint |
| Complaints | `POST /api/complaints/{id}/image` | `CITIZEN` | Upload complaint photo attachment |
| Complaints | `GET /api/complaints/my` | `CITIZEN` | Paginated list of own complaints |
| Complaints | `GET /api/complaints/officer/my` | `OFFICER` | Paginated list of assigned tasks |
| Complaints | `PUT /api/complaints/{id}/status` | `OFFICER` | Update status (`IN_PROGRESS`, `RESOLVED`) |
| Complaints | `PUT /api/complaints/{id}/reopen` | `CITIZEN` | Reopen a resolved complaint within 7 days |
| Complaints | `POST /api/complaints/{id}/feedback` | `CITIZEN` | Submit resolution feedback rating (1-5) |
| Complaints | `GET /api/complaints` | `STATE_ADMIN`, `SUPER_ADMIN` | Filtered, paginated complaint search |
| Complaints | `GET /api/complaints/escalated` | `STATE_ADMIN`, `SUPER_ADMIN` | Active escalated complaints queue |
| Complaints | `PUT /api/complaints/{id}/assign` | `STATE_ADMIN`, `SUPER_ADMIN` | Assign or reassign complaint to officer |
| Complaints | `GET /api/complaints/{id}` | Role-scoped | Detailed complaint view with status history |
| Complaints | `GET /api/complaints/track/{trackingId}` | Public | Public status tracking by tracking ID |
| Dashboard | `GET /api/dashboard/stats` | `STATE_ADMIN`, `SUPER_ADMIN` | Status, priority, department, and 30-day trend stats |
| Dashboard | `GET /api/dashboard/officer-performance` | `STATE_ADMIN`, `SUPER_ADMIN` | Per-officer assignment, resolution, and overdue metrics |
| Dashboard | `GET /api/dashboard/my-summary` | `CITIZEN`, `OFFICER` | Personal complaint status summary counts |
| Admin | `POST / PUT / DELETE /api/admin/departments` | `SUPER_ADMIN` | Create, update, or delete departments |
| Admin | `POST / PUT / DELETE /api/admin/categories` | `SUPER_ADMIN` | Create, update, or delete categories |
| Admin | `POST / GET /api/admin/users` | `SUPER_ADMIN` | Provision and filter staff/citizen accounts |
| Admin | `PUT /api/admin/users/{id}/enabled` | `SUPER_ADMIN` | Enable or disable a user account |
| Admin | `POST /api/admin/escalation/run` | `SUPER_ADMIN` | Manually trigger an SLA escalation pass |

## Project Structure

```text
.
├── .github/workflows/ci.yml       # GitHub Actions backend verify + frontend build
├── Dockerfile                     # Multi-stage Java 17 backend container
├── docker-compose.yml             # MySQL 8 + Spring Boot backend stack
├── pom.xml                        # Maven build and Spring Boot dependencies
├── src/
│   ├── main/
│   │   ├── java/com/smartcity/complaint/
│   │   │   ├── config/            # EssentialDataSeeder, DemoDataSeeder, OpenApiConfig, SchedulingConfig, WebConfig
│   │   │   ├── controller/        # Auth, Complaint, Dashboard, Admin, Lookup, Officer controllers
│   │   │   ├── dto/               # Request and response DTOs
│   │   │   ├── entity/            # JPA entities and enums
│   │   │   ├── exception/         # Domain exceptions and GlobalExceptionHandler
│   │   │   ├── repository/        # Spring Data JPA repositories and Specifications
│   │   │   ├── scheduler/         # SlaEscalationScheduler
│   │   │   ├── security/          # JWT filter, SecurityConfig, AccessGuard, UserDetailsService
│   │   │   ├── service/           # Auth, Complaint, Admin, Dashboard, FileStorage, SLA services
│   │   │   └── util/              # CurrentUserUtil
│   │   └── resources/
│   │       ├── application.properties       # Common configuration + Actuator + CORS
│   │       ├── application-dev.properties   # Local development defaults
│   │       └── application-prod.properties  # Strict production env-var configuration
│   └── test/
│       └── java/com/smartcity/complaint/
│           ├── security/          # AccessGuardTest
│           └── service/           # AuthServiceTest, ComplaintServiceTest, SlaEscalationServiceTest
├── frontend/
│   ├── Dockerfile                 # Multi-stage Node 20 build + nginx SPA server
│   ├── nginx.conf                 # SPA fallback routing to /index.html
│   ├── package.json
│   └── src/
│       ├── api/                   # Axios client and resource API modules
│       ├── components/            # Reusable UI, ErrorBoundary, maps, modals, badges, timeline
│       ├── context/               # AuthContext and LiveContext polling/notifications
│       ├── hooks/                 # useAuth
│       ├── layouts/               # PublicLayout and DashboardLayout
│       ├── pages/                 # Public, Citizen, Officer, and Admin route pages
│       └── utils/                 # Date formatting, roles, Leaflet icons, validators
└── docs/screenshots/              # Screenshot assets referenced below
```

## Testing

Backend verification (compiles and runs JUnit 5 + Mockito unit tests):

```bash
mvn clean verify
```

Frontend production bundle check:

```bash
cd frontend
npm run build
```

## Screenshots

Place captured screenshots under `docs/screenshots/` to render them below:

- `docs/screenshots/landing-page.png` — Public portal home and tracking search
- `docs/screenshots/citizen-dashboard.png` — Citizen overview, active steppers, and recent activity
- `docs/screenshots/submit-complaint.png` — Complaint submission form with Leaflet location pin
- `docs/screenshots/officer-tasks.png` — Officer task list and resolution modal
- `docs/screenshots/admin-dashboard.png` — Operations dashboard charts and escalation queue

## Limitations and Future Scope

- **Polling instead of WebSockets:** Dashboards and detail views poll the REST API every 15 seconds while the browser tab is active; migrating to WebSockets or Server-Sent Events would eliminate polling intervals and push instant notifications.
- **Local filesystem attachments:** Uploaded complaint photos are stored on the local disk (`UPLOAD_DIR`). Multi-replica deployments would require object storage such as Amazon S3 or Google Cloud Storage.
- **Single-instance scheduler:** `SlaEscalationScheduler` runs via Spring `@Scheduled` inside a single application process. Running multiple backend replicas would require a distributed lock (such as ShedLock) to avoid concurrent escalation passes.
- **No external notification channels:** Escalations and status transitions update in-app history and UI badges only; email or SMS alerts to citizens and officers are left as future work.
