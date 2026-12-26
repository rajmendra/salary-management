# Planning notes

## Goal
A minimal yet usable salary management tool for the HR manager of an organization with 10,000 employees.

## Requirements traced to the plan

| Brief | Plan | Priority |
|---|---|---|
| Add, view, update, delete employees via UI | Employee list, details and form | Must |
| Full name, job title, country, salary, other useful data | Also code, email, department, employment type, status, hire date | Must |
| Min, max, average salary in a country | Country insights | Must |
| Average salary for a job title in a country | Job title insights | Must |
| Other meaningful metrics | Six metrics, listed below | Must |
| Backend as per the JD, relational database | Ruby on Rails API, PostgreSQL | Must |
| ReactJS or NextJS, component library | React, TypeScript, MUI | Must |
| Seed 10,000 employees from the two name files | Repeatable script using bulk inserts, with a benchmark | Must |
| Fully functional deployed software | Docker image on a public host | Must |
| Video demo | 3 to 4 minute walkthrough | Must |
| Meaningful, fast, deterministic unit tests | Tests first for core rules; fixed dates and random seeds; coverage reported in CI | Must |
| Incremental commits | Small commits, each one working | Must |
| Planning, diagrams, prompts, trade-offs, performance | The `docs` folder | Must |

## Additions beyond the brief

| Feature | Priority |
|---|---|
| Login | Must |
| Salary history with reason and author | Should |
| Excel/CSV add and update, export, bulk percentage raises | Should |
| Audit log of every HR action | Extra |
| Encrypted employee bank accounts | Extra |

Work runs in priority order. If time runs short, extras are cut first.

## Extra metrics
1. Median salary
2. Headcount by country and department
3. Monthly salary cost by country and department
4. Salary distribution
5. Pay outliers: over 25% from the median for the same job and country, in groups of 5 or more
6. No raise in 12 months or more

## Decisions and trade-offs

| Decision | Why | Cost |
|---|---|---|
| One Rails app serving the React build | One deployment, same-origin cookies, simple to run | UI and API are released together |
| PostgreSQL over SQLite | Built-in percentiles, partial and trigram indexes, concurrent writes | Needs a database server |
| Never mix currencies | An average of rupees and dollars means nothing | No single global total |
| Exact decimals for money | Floats cause rounding errors | None that matter here |
| Job titles and departments as tables | Typos would split the averages | New titles must be added before use |
| Current salary on the employee, plus a history table | Fast insights with a full record | Two writes, kept in one transaction |
| Server-side sessions over JWT | Logout ends access at once | One lookup per request |
| Uploads are checked, previewed, then saved whole | A half-saved file is hard to repair | One bad row blocks the file |
| Payroll moved to the future plan | The brief covers salary data and insights, not paying people | HR still pays salaries in another system |

## What changed during the build
- Only the parts of Rails the API uses are installed, not mailers, file storage or websockets.
- Sorting by salary needs a country filter. Ranking rupees against dollars would mislead.
- A move to a country with another currency counts as a pay change, even if the number stays the same.
- A group raise stops if the number of people differs from the preview that HR approved.

## Insights across all countries
The insights page opens on every country side by side. People are counted across countries, but pay is never totalled, because that would add up different currencies. A single total would need exchange rates with a date and a source, which is a possible next step.

## Audit log
- **Recorded:** logging in and out, failed logins on real accounts, adding, editing and deleting employees, group raises, uploads, exports and bank account changes.
- **Not recorded:** viewing pages and previews, which change nothing.
- **Edits keep only what changed**, with the value before and after. Copying the whole record each time would hide the change and waste space.
- **Adding and deleting keep the full record**, so a deleted employee can still be looked up.
- **Uploads** add one entry for the file and one for each person it changed. A group raise is a single entry, because the pay history already holds each person's change.
- **Growth:** entries would be split by month and kept for a set period.

## Assumptions
- Salary is annual and before tax, in the country's currency.
- Each employee has one country, department and job title.
- Only active employees count in insights.
- The two name files were not supplied, so the lists in `backend/db/seed_data` are our own.
- All data is generated. No real people or bank accounts.

## Future plan: payroll
Not built in this version. The current tables would not need to change.

- **Modes:** manual (HR reviews and confirms) or automatic (a daily job on a set pay day), chosen per country.
- **New tables:** `payroll_schedules`, `payroll_runs` and `salary_payments`.
- **No double payment:** one run per country per month, and one payment per employee per run.
- **Fixed history:** each payment keeps its own amount, so later raises do not change it.
- **Missing bank account:** that payment is held while everyone else is paid.
- **Deletion:** an employee who has been paid could only be marked inactive.

## Deliberately left out
Tax and deductions, payslips, bonuses, part-month pay, real bank transfers, second-person approval, roles, password reset, employee self-service, multiple companies.
