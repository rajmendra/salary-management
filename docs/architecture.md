# Architecture

## System

```mermaid
flowchart LR
  HR[HR manager] --> UI[React and MUI]
  UI -->|JSON over HTTPS| API[Rails API]
  API --> S[Services: salary change, bulk import and raises]
  API --> Q[Queries: insights, employee search]
  S --> DB[(PostgreSQL)]
  Q --> DB
```

- **Controllers** check the session and input, then call a service or query.
- **Services** hold rules that write data, each in one transaction.
- **Queries** hold the insight calculations, run in SQL.

The React app is built once and served by Rails, so the UI and API share one address and one deployment.

## Data model: 9 tables

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ salary_changes : makes
  users |o--o{ audit_events : causes
  countries ||--o{ employees : has
  departments ||--o{ employees : has
  job_titles ||--o{ employees : has
  employees ||--o{ salary_changes : has
  employees ||--o{ bank_accounts : has
```

## Rules enforced by the database
- Employee code and email are unique.
- Salary is greater than zero.
- Status is active or inactive.
- One active bank account per employee.

## Main indexes
- Country, job title and salary, for active employees: insights
- Department: filters
- Trigram on full name: search

## Security
- Passwords hashed with bcrypt; HttpOnly, Secure cookie; limited login attempts.
- Every change needs a custom header that other sites cannot send, which blocks forged requests.
- Bank account numbers encrypted, kept out of logs, and shown only as the last 4 digits.
- **Too many requests:** each address may make 300 API requests a minute, and each user 10 exports, uploads or raises. Page and file sizes are limited too. Large network attacks are left to the host, which puts Cloudflare in front of the app.
- Every action by an HR user goes into the audit log, in the same transaction as the change. The app offers no way to edit or delete an entry, although someone with direct database access still could.
- Secrets come from environment variables and are never committed.

## Growth path

| Size | Change |
|---|---|
| 10,000 employees (built) | One app, one database, indexed queries |
| About 1 million (queries measured) | Cursor pagination, cached insights, background imports, more app servers with a shared store for request limits |
| Many millions | Read replicas, precomputed insight tables, partitioning |

Payroll is a planned extension. See the future plan in `planning.md`.

Measured timings at 10,000 and 1 million employees are in [performance.md](performance.md).
