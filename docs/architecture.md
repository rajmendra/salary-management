# Architecture

**Status:** planned design, written before any code.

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

## Data model: 8 tables

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ salary_changes : makes
  countries ||--o{ employees : has
  departments ||--o{ employees : has
  job_titles ||--o{ employees : has
  employees ||--o{ salary_changes : has
  employees ||--o{ bank_accounts : has
```

## Rules enforced by the database
- Employee code and email are unique.
- Salary is greater than zero.
- One active bank account per employee.

## Main indexes
- Country, job title and salary, for active employees: insights
- Department: filters
- Trigram on full name: search

## Security
- Passwords hashed with bcrypt; HttpOnly, Secure cookie; CSRF protection; limited login attempts.
- Bank account numbers encrypted, kept out of logs, and shown only as the last 4 digits.
- Secrets come from environment variables and are never committed.

## Growth path

| Size | Change |
|---|---|
| 10,000 employees (built) | One app, one database, indexed queries |
| About 1 million | Cursor pagination, cached insights, background imports, more app servers |
| Many millions | Read replicas, precomputed insight tables, partitioning |

Payroll is a planned extension. See the future plan in `planning.md`.

Measured timings will be added after the build. None are claimed yet.
