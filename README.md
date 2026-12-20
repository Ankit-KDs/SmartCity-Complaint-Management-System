# Smart-City Complaint Management System

Backend REST API for municipal civic complaint registration, department routing, SLA tracking, automated escalation, role-based access control, and analytics dashboards.

## Tech Stack

- Java 17
- Spring Boot 3.2.5 (Web, Data JPA, Security, Validation)
- MySQL 8 / MariaDB
- JWT (`jjwt` 0.12.6)
- Springdoc OpenAPI / Swagger UI (`2.5.0`)
- Lombok
- JUnit 5 & Mockito

## Features

- Citizen registration and stateless JWT authentication (`BCrypt` password hashing, disabled-user enforcement).
- Multi-state and multi-department complaint lifecycle (`SUBMITTED` -> `ASSIGNED` -> `IN_PROGRESS` -> `RESOLVED` -> `REOPENED`, plus `ESCALATED` flag).
- Automatic tracking ID generation (`SC-YYYY-NNNNNN`) and public tracking without authentication.
- Image attachment upload with extension, size (2 MB), and magic-byte validation.
- Priority-weighted SLA deadlines (`LOW`/`MEDIUM`: 1.0x, `HIGH`: 0.75x, `CRITICAL`: 0.50x of category SLA hours).
- Scheduled SLA escalation engine running in transactional batches of 100 with idempotent level upgrades and `System` history audit entries.
- State-scoped dynamic filtering, sorting, and pagination via JPA Specifications (`AccessGuard`).
- Citizen feedback ratings (1-5) for resolved complaints and 7-day reopen window.
- Role-specific dashboard summaries, department breakdowns, 30-day trends, and officer performance metrics.
- Super admin management APIs for departments, categories, user provisioning, and manual escalation triggers.

## Role Permissions

| Role | Capabilities | State Scope |
| :--- | :--- | :--- |
| `CITIZEN` | Register, submit complaints, upload complaint image, view own complaints, reopen within 7 days, submit feedback, view personal summary | Own state on registration |
| `OFFICER` | View assigned complaints, transition assigned complaints (`IN_PROGRESS`, `RESOLVED`), view personal summary | Assigned state & department |
| `STATE_ADMIN` | View state complaints and escalated queue, assign officers, view dashboard stats, officer performance, and state officers | Restricted to own state |
| `SUPER_ADMIN` | All `STATE_ADMIN` actions across all states, manage departments/categories/users, enable or disable accounts, trigger SLA escalation | All states |

## How SLA Escalation Works

1. On complaint creation, `slaDeadline` is calculated from the category's `slaHours` multiplied by the priority factor (`LOW`/`MEDIUM`: `1.0`, `HIGH`: `0.75`, `CRITICAL`: `0.50`).
2. `SlaEscalationScheduler` runs periodically (`app.sla.check-interval-ms`, default `60000` ms) when `app.sla.enabled=true` and invokes `SlaEscalationService.escalateOverdueComplaints()`.
3. Eligible complaints are fetched in a single query (`slaDeadline < now` and `status != RESOLVED`) and processed in `REQUIRES_NEW` transactional batches of 100:
   - **Level 1:** overdue by 0 to 24 hours
   - **Level 2:** overdue by more than 24 hours
   - **Level 3:** overdue by more than 72 hours
4. Escalation keeps the complaint's current `status` and `assignedOfficer` unchanged, sets `escalated = true`, updates `escalationLevel` only when the computed level is higher than the current level, and writes a `ComplaintStatusHistory` record with `changedBy = null` (displayed as `System`).
5. When a citizen reopens a resolved complaint (within 7 days), `slaDeadline` is reset to `now + category.slaHours`, `escalationLevel` is reset to `0`, and `escalated` is reset to `false`.

## Local Setup

### Prerequisites

- JDK 17+
- Maven 3.9+
- MySQL 8+ (or MariaDB)

### Environment Variables

Configure via environment variables (see `.env.example`):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `DB_URL` | JDBC connection URL | `jdbc:mysql://localhost:3306/smartcity_complaints?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | Database username | `root` |
| `DB_PASSWORD` | Database password | *(empty)* |
| `JWT_SECRET` | HMAC signing key (min 32 bytes) | `local-dev-jwt-secret-key-change-in-production-32bytes` |
| `JWT_EXPIRATION_MS` | JWT validity duration in ms | `86400000` |
| `UPLOAD_DIR` | Local directory for uploaded images | `uploads` |
| `ADMIN_EMAIL` | Bootstrap super admin login email | `superadmin@demo.com` |
| `ADMIN_PASSWORD` | Bootstrap super admin password | `Password@123` |
| `APP_SEED_DEMO` | Enable demo users and 35 sample complaints (`app.seed.demo`) | `true` |
| `JPA_SHOW_SQL` | Enable Hibernate SQL logging | `false` |
| `SLA_CHECK_ENABLED` | Enable scheduled SLA escalation job | `true` |
| `SLA_CHECK_INTERVAL_MS` | SLA job delay between runs (ms) | `60000` |

### Run Locally

```powershell
# Example if MySQL/MariaDB runs on a custom port or requires a password:
$env:DB_URL="jdbc:mysql://localhost:3306/smartcity_complaints?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_PASSWORD="your_mysql_password"

mvn spring-boot:run
```

Run tests:

```powershell
mvn clean test
```

## Swagger UI

Once running, open:

- `http://localhost:8080/swagger-ui/index.html`

## Data Seeding & Accounts

Startup seeding is split into two ordered components:

1. **Essential seeding (`EssentialDataSeeder`)** — always runs idempotently:
   - Seeds 36 Indian states and union territories, 4 departments (`Water`, `Roads`, `Electricity`, `Sanitation`), and 8 complaint categories with SLA hours.
   - Seeds one `SUPER_ADMIN` account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` (local defaults `superadmin@demo.com` / `Password@123`, BCrypt hashed) if missing.
2. **Demo seeding (`DemoDataSeeder`)** — runs only when `app.seed.demo=true` (`APP_SEED_DEMO=true`, default locally) and skips if any complaints already exist:
   - Seeds demo accounts (`citizen@demo.com`, `officer@demo.com`, `stateadmin@demo.com`, extra state officers and citizens, all with `Password@123`).
   - Seeds 35 realistic complaints across the last 60 days with status histories and overdue items for SLA escalation testing.

Set `APP_SEED_DEMO=false` in production so only essential reference data and the configured `SUPER_ADMIN` account are created.

## Project Structure

```text
src/
├── main/
│   ├── java/com/smartcity/complaint/
│   │   ├── config/        # EssentialDataSeeder, DemoDataSeeder, OpenApiConfig, SchedulingConfig, WebConfig
│   │   ├── controller/    # Auth, Complaint, Dashboard, Admin, Lookup, Officer controllers
│   │   ├── dto/           # Request and response DTOs
│   │   ├── entity/        # JPA entities and enums
│   │   ├── exception/     # Custom exceptions and GlobalExceptionHandler
│   │   ├── repository/    # Spring Data JPA repositories and Specifications
│   │   ├── scheduler/     # SlaEscalationScheduler
│   │   ├── security/      # JWT filter, SecurityConfig, AccessGuard, UserDetailsService
│   │   ├── service/       # Business logic services
│   │   └── util/          # CurrentUserUtil
│   └── resources/
│       └── application.properties
└── test/
    └── java/com/smartcity/complaint/
        ├── security/      # AccessGuardTest
        └── service/       # AuthServiceTest, ComplaintServiceTest, SlaEscalationServiceTest
```

## API Overview

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Auth | `POST /api/auth/register` | Public | Register a citizen account |
| Auth | `POST /api/auth/login` | Public | Authenticate and receive JWT |
| Auth | `GET /api/auth/me` | Authenticated | Current user profile |
| Lookup | `GET /api/states` | Authenticated | List states |
| Lookup | `GET /api/departments` | Authenticated | List departments |
| Lookup | `GET /api/categories` | Authenticated | List categories with SLA hours |
| Lookup | `GET /api/officers` | `STATE_ADMIN`, `SUPER_ADMIN` | List active officers with open counts |
| Complaints | `POST /api/complaints` | `CITIZEN` | Create a new complaint |
| Complaints | `POST /api/complaints/{id}/image` | `CITIZEN` | Upload complaint image |
| Complaints | `GET /api/complaints/my` | `CITIZEN` | Paginated list of own complaints |
| Complaints | `GET /api/complaints/officer/my` | `OFFICER` | Paginated list of assigned complaints |
| Complaints | `PUT /api/complaints/{id}/status` | `OFFICER` | Update status (`IN_PROGRESS`, `RESOLVED`) |
| Complaints | `PUT /api/complaints/{id}/reopen` | `CITIZEN` | Reopen resolved complaint within 7 days |
| Complaints | `POST /api/complaints/{id}/feedback` | `CITIZEN` | Submit feedback rating (1-5) |
| Complaints | `GET /api/complaints` | `STATE_ADMIN`, `SUPER_ADMIN` | Filtered, paginated complaint search |
| Complaints | `GET /api/complaints/escalated` | `STATE_ADMIN`, `SUPER_ADMIN` | Active escalated complaints queue |
| Complaints | `PUT /api/complaints/{id}/assign` | `STATE_ADMIN`, `SUPER_ADMIN` | Assign complaint to officer |
| Complaints | `GET /api/complaints/{id}` | Role-scoped | Detailed complaint view with history |
| Complaints | `GET /api/complaints/track/{trackingId}` | Public | Public status tracking by tracking ID |
| Dashboard | `GET /api/dashboard/stats` | `STATE_ADMIN`, `SUPER_ADMIN` | Status, priority, department, and 30-day trend stats |
| Dashboard | `GET /api/dashboard/officer-performance` | `STATE_ADMIN`, `SUPER_ADMIN` | Per-officer assignment and resolution metrics |
| Dashboard | `GET /api/dashboard/my-summary` | `CITIZEN`, `OFFICER` | Personal complaint summary counts |
| Admin | `POST / PUT / DELETE /api/admin/departments` | `SUPER_ADMIN` | Create, update, or delete departments |
| Admin | `POST / PUT / DELETE /api/admin/categories` | `SUPER_ADMIN` | Create, update, or delete categories |
| Admin | `POST / GET /api/admin/users` | `SUPER_ADMIN` | Provision and list `OFFICER`/`STATE_ADMIN` users |
| Admin | `PUT /api/admin/users/{id}/enabled` | `SUPER_ADMIN` | Enable or disable a user account |
| Admin | `POST /api/admin/escalation/run` | `SUPER_ADMIN` | Manually run the SLA escalation job |

## Screenshots

*Screenshots will be added once the frontend UI is integrated.*
