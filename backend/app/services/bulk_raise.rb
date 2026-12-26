# Raises pay by a percentage for every active employee in a scope.
class BulkRaise
  include ActiveModel::Model

  class SelectionChanged < StandardError; end

  attr_accessor :scope, :user
  attr_reader :percent, :reason

  validates :percent, numericality: { greater_than: 0, less_than_or_equal_to: 50 }
  validates :reason, presence: true, length: { maximum: 200 }

  def percent=(value)
    @percent = BigDecimal(value.to_s, exception: false)
  end

  def reason=(value)
    @reason = value.to_s.strip
  end

  # Totals stay separate for each currency.
  def preview
    rows = employees.joins(:country).group("countries.currency_code").order("countries.currency_code")
      .pluck("countries.currency_code", Arel.sql("COUNT(*)"), Arel.sql("SUM(salary)"), Arel.sql("SUM(#{raised_salary})"))

    {
      headcount: rows.sum { |row| row[1] },
      inactive: scope.where.not(status: "active").count,
      totals: rows.map { |currency, headcount, before, after| { currency:, headcount:, before:, after: } }
    }
  end

  # One statement updates the salaries and writes the history, however many people there are.
  # HR approved a certain number of people. If that number has changed since, nothing is saved.
  def apply!(expected_headcount:)
    Employee.transaction do
      changed = Employee.connection.exec_update(Employee.sanitize_sql([ <<~SQL, { reason:, user: user&.id, now: Time.current } ]))
        WITH before AS (
          SELECT id, salary FROM employees WHERE id IN (#{employees.select(:id).to_sql}) ORDER BY id FOR UPDATE
        ), raised AS (
          UPDATE employees SET salary = #{raised_salary("before.salary")}, updated_at = :now
          FROM before WHERE employees.id = before.id
          RETURNING employees.id, before.salary AS old_salary, employees.salary AS new_salary, employees.country_id
        )
        INSERT INTO salary_changes (employee_id, old_salary, new_salary, old_currency, new_currency, reason, changed_by_id, created_at)
        SELECT raised.id, old_salary, new_salary, currency_code, currency_code, :reason, :user, :now
        FROM raised JOIN countries ON countries.id = raised.country_id
      SQL
      raise SelectionChanged if changed != expected_headcount
      changed
    end
  end

  private

  def employees = scope.merge(Employee.active)

  def raised_salary(column = "salary")
    Employee.sanitize_sql([ "ROUND(#{column} * (1 + ?::numeric / 100), 2)", percent.to_s("F") ])
  end
end
