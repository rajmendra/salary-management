# Salary Management

A web app for the HR manager of an organization with 10,000 employees. It keeps employee and pay records in one place and answers everyday questions about salaries.

**Live app:** https://salary-management-024p.onrender.com
**Login:** `hr@example.com` / `demo-password-123`

All people, salaries and accounts are generated. The free host sleeps when idle, so the first visit can take about a minute.

## What it does

| Area | Features |
|---|---|
| Employees | Add, view, edit and delete; search, filters, sorting and paging |
| Insights by country | Minimum, maximum, average and median salary; headcount; monthly cost; distribution; departments |
| Insights by job title | Average, median and range for a job title in a country |
| Pay to look at | People paid far from the median for their job, and people with no raise for a year |
| Pay changes | Full history with the reason and author; percentage raises for a whole group, with a preview |
| Files | Excel or CSV upload with a full check before saving; export to Excel |
| Bank accounts | Encrypted numbers, shown only as the last four digits |

## Run it

With Docker, everything starts on http://localhost:3000 with 10,000 employees:

```sh
docker compose up --build
```

For development you need Ruby 3.3, Node 22 and PostgreSQL 16:

```sh
# Once: a database user that matches backend/config/database.yml
createuser --createdb salary && psql -d postgres -c "ALTER USER salary PASSWORD 'salary'"

cd backend && bundle install && bin/rails db:prepare && bin/rails server
cd frontend && npm install && npm run dev      # http://localhost:5173
```

## Test it

```sh
cd backend && bin/rails test         # add COVERAGE=1 for a report
cd frontend && npm test              # npm run coverage for a report
```

CI runs both, then builds the production image, starts it and logs in.

## Seed data

```sh
bin/rails db:seed                    # replaces all employees, about 2 seconds
COUNT=1000000 bin/rails db:seed      # any number of employees
```

Names come from `backend/db/seed_data/first_names.txt` and `last_names.txt`. The same data is generated on every run. In production, existing employees are kept unless `RESET_DATA=yes` is set.

## Where things are

```
backend/app/queries      Search and salary calculations, done in SQL
backend/app/services     Rules that write: pay changes, raises, uploads
backend/app/controllers  Thin: check the login and input, then call one of the above
frontend/src/pages       One file for each screen
frontend/src/api         The only code that talks to the server
docs                     Planning, architecture and performance
```

## Good to know

- **Currencies are never mixed.** Every figure belongs to one country, and sorting by salary needs a country filter.
- **Part-time salaries count as entered.** Compare full-time equivalents if that matters.
- **An old export overwrites newer changes.** The preview shows how many salaries would change, so check it before saving.
- **There is one kind of user.** Roles, password reset and payroll are described as next steps in [the plan](docs/planning.md).

More: [planning and trade-offs](docs/planning.md) · [architecture](docs/architecture.md) · [performance](docs/performance.md)
