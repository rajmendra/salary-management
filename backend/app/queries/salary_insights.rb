# Salary figures for active employees, in one country or in all of them.
# Amounts are only ever combined within a country, so currencies never mix.
# PostgreSQL does the calculations. Ruby never loads the employees.
class SalaryInsights
  OUTLIER_PERCENT = 25
  MIN_GROUP_SIZE = 5 # A median of two or three people says little.
  LIST_LIMIT = 50
  REVIEW_AFTER = 12.months

  FIGURES = {
    headcount: "COUNT(*)",
    minimum: "MIN(salary)",
    maximum: "MAX(salary)",
    average: "ROUND(AVG(salary), 2)",
    median: "ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary))::numeric, 2)",
    monthly_cost: "ROUND(SUM(salary) / 12, 2)"
  }.freeze

  def self.headcount_by_country
    active = "COUNT(employees.id) FILTER (WHERE employees.status = 'active')"
    Country.left_joins(:employees).group(:id).order(:name).pluck(:id, :name, :currency_code, Arel.sql(active))
      .map { |id, name, currency, headcount| { id:, name:, currency:, headcount: } }
  end

  # Leave the country out to cover every country.
  def initialize(country = nil)
    @country = country
  end

  def summary
    FIGURES.keys.zip(employees.pick(*figures)).to_h
  end

  # One row for each country, each in its own currency.
  def by_country
    employees.joins(:country).group("countries.id").order("countries.name")
      .pluck("countries.id", "countries.name", "countries.currency_code", *figures)
      .map { |id, name, currency, *values| { id:, name:, currency:, **FIGURES.keys.zip(values).to_h } }
  end

  # People can be counted across countries. Their pay cannot be added up.
  def headcount_by_department
    employees.joins(:department).group("departments.id").order("departments.name")
      .pluck("departments.id", "departments.name", Arel.sql("COUNT(*)"))
      .map { |id, name, headcount| { id:, name:, headcount: } }
  end

  def by_job_title = grouped_by(:job_title)
  def by_department = grouped_by(:department)

  # Splits the range between the lowest and highest salary into equal steps.
  def distribution(buckets: 12)
    minimum, maximum = employees.pick("MIN(salary)", "MAX(salary)")
    return [] unless minimum
    return [ { from: minimum, to: maximum, headcount: employees.count } ] if minimum == maximum

    # WIDTH_BUCKET puts the maximum itself in an extra bucket, so LEAST pulls it back.
    bucket = Employee.sanitize_sql([ "LEAST(WIDTH_BUCKET(salary, ?, ?, ?), ?)", minimum, maximum, buckets, buckets ])
    counts = employees.group(Arel.sql(bucket)).count
    step = (maximum - minimum) / buckets

    (1..buckets).map do |n|
      { from: (minimum + step * (n - 1)).round(2), to: (minimum + step * n).round(2), headcount: counts.fetch(n, 0) }
    end
  end

  # People paid far from the median of others with the same job title in the same country.
  def outliers
    rows = select_all(<<~SQL, group_size: MIN_GROUP_SIZE, percent: OUTLIER_PERCENT, limit: LIST_LIMIT)
      WITH medians AS (
        SELECT country_id, job_title_id, PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)::numeric AS median
        FROM employees
        WHERE status = 'active' #{in_country}
        GROUP BY country_id, job_title_id
        HAVING COUNT(*) >= :group_size
      ), compared AS (
        SELECT e.id, e.full_name, e.employee_code, t.name AS job_title, c.name AS country, c.currency_code AS currency,
               e.salary, ROUND(m.median, 2) AS median,
               (e.salary / m.median - 1) * 100 AS difference
        FROM employees e
        JOIN medians m USING (country_id, job_title_id)
        JOIN job_titles t ON t.id = e.job_title_id
        JOIN countries c ON c.id = e.country_id
        WHERE e.status = 'active' #{in_country}
      )
      SELECT id, full_name, employee_code, job_title, country, currency, salary, median,
             ROUND(difference)::integer AS percent_from_median, COUNT(*) OVER () AS total
      FROM compared
      WHERE ABS(difference) > :percent
      ORDER BY ABS(difference) DESC, id
      LIMIT :limit
    SQL

    listed(rows)
  end

  # People with no raise for a year or more, counting from the day they were hired.
  def overdue_reviews
    rows = select_all(<<~SQL, cutoff: REVIEW_AFTER.ago.to_date, limit: LIST_LIMIT)
      SELECT e.id, e.full_name, t.name AS job_title, c.name AS country, c.currency_code AS currency, e.salary,
             GREATEST(e.hired_on, last_raise.on_date) AS unchanged_since, COUNT(*) OVER () AS total
      FROM employees e
      JOIN job_titles t ON t.id = e.job_title_id
      JOIN countries c ON c.id = e.country_id
      LEFT JOIN LATERAL (
        SELECT MAX(created_at)::date AS on_date FROM salary_changes
        WHERE employee_id = e.id AND new_salary > old_salary AND new_currency = old_currency
      ) last_raise ON true
      WHERE e.status = 'active' #{in_country} AND GREATEST(e.hired_on, last_raise.on_date) <= :cutoff
      ORDER BY unchanged_since, e.id
      LIMIT :limit
    SQL

    listed(rows)
  end

  private

  # The query counts every match before the limit, and repeats that total on each row.
  def listed(rows) = { total: rows.first&.fetch(:total) || 0, employees: rows.map { |row| row.except(:total) } }

  def employees = @country ? Employee.active.where(country: @country) : Employee.active

  # Only the employees table has a country_id where this is used.
  def in_country = @country ? Employee.sanitize_sql([ "AND country_id = ?", @country.id ]) : ""

  def figures = FIGURES.values.map { |sql| Arel.sql(sql) }

  def grouped_by(association)
    table = association.to_s.pluralize
    employees.joins(association).group("#{table}.id", "#{table}.name").order("#{table}.name")
      .pluck("#{table}.id", "#{table}.name", *figures)
      .map { |id, name, *values| { id:, name:, **FIGURES.keys.zip(values).to_h } }
  end

  def select_all(sql, **values)
    Employee.connection.select_all(Employee.sanitize_sql([ sql, values ])).map(&:symbolize_keys)
  end
end
