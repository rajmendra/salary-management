# Performance

Measured on a two-core Linux machine with PostgreSQL 16 on the same machine. Hosted times will differ. Repeat the query timings with `bin/rails runner script/benchmark.rb`.

## Queries
Middle value of seven runs, with the Rails query cache off. The largest country holds about 30% of employees.

| Query | 10,000 employees | 1,000,000 employees |
|---|---|---|
| First page of employees | 12 ms | 46 ms |
| Page 300 of employees | 23 ms | 57 ms |
| Search by name | 42 ms | 30 ms |
| Filter by country, sort by salary | 14 ms | 113 ms |
| Country summary | 4 ms | 95 ms |
| Salary distribution | 8 ms | 107 ms |
| Job title figures | 6 ms | 109 ms |
| Pay outliers, one country | 6 ms | 643 ms |
| Overdue reviews, one country | 8 ms | 762 ms |
| All countries side by side | 14 ms | 458 ms |
| Pay outliers, all countries | 13 ms | 1,823 ms |
| Overdue reviews, all countries | 20 ms | 1,804 ms |

At the required size, everything answers in under 50 ms. At 100 times that size, all but two stay under a second. Those two read every active employee, so they would be the first to precompute.

**What makes the difference**
- An index on country, job title and salary that holds only active employees
- A trigram index, so a search for part of a name does not read every row
- Calculations in SQL, so Ruby never loads the employees

## Seed script

| Approach | Rows | Time |
|---|---|---|
| Saving one model at a time | 2,000 | 9.9 s |
| Batched inserts, as built | 10,000, plus salary history | 2.1 to 2.4 s |
| Batched inserts, as built | 1,000,000, plus salary history | 223 s |

## Files with 10,000 rows

| Task | Time |
|---|---|
| Export to Excel | 1.1 s |
| Check an Excel upload | 8.7 s |
| Check and save a CSV upload that changes every salary, with history and audit entries | 7.9 s |

Reading the Excel format takes 5.4 of those 8.7 seconds. An upload uses the same number of queries for one row as for many, and a test enforces that. Larger files should move to a background job.
