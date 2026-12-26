# A small example of an upload: new people on the first sheet, and how to fill it in on the others.
# It is built from the current countries, departments and job titles, so it is always valid.
class EmployeeSample
  PEOPLE = [ [ "Asha Sample", 95_000 ], [ "Ben Sample", 85_000 ], [ "Clara Sample", 64_000.50 ] ].freeze

  GUIDE = [
    [ "Employee code", "Leave empty to add a new person. Fill in to change an existing one." ],
    [ "Full name", "Needed for new people." ],
    [ "Email", "Needed for new people. Each person needs their own." ],
    [ "Country", "Needed for new people. Use a name from the Allowed values sheet." ],
    [ "Currency", "Optional. If filled in, it must match the country." ],
    [ "Annual salary", "Needed for new people. Yearly amount before tax, above zero." ],
    [ "Department", "Needed for new people. Use a name from the Allowed values sheet." ],
    [ "Job title", "Needed for new people. Use a name from the Allowed values sheet." ],
    [ "Employment type", "Optional for new people. Full time if the column is left out." ],
    [ "Status", "Optional for new people. Active if the column is left out." ],
    [ "Hired on", "Needed for new people. Write the date as 2026-01-31." ],
    [ "Reason for salary change", "Optional. Kept in the salary history when a salary changes." ]
  ].freeze

  def to_xlsx
    EmployeeSheet.to_xlsx(rows) do |workbook, heading|
      workbook.add_worksheet(name: "How to fill in") do |sheet|
        sheet.add_row [ "Column", "What to enter" ], style: heading
        GUIDE.each { |row| sheet.add_row row }
        sheet.add_row []
        sheet.add_row [ "To change existing people", "Keep the Employee code column and only the columns you want to change." ]
      end
      workbook.add_worksheet(name: "Allowed values") do |sheet|
        sheet.add_row [ "Country", "Currency", "Department", "Job title", "Employment type", "Status" ], style: heading
        allowed_values.each { |row| sheet.add_row row }
      end
    end
  end

  private

  def countries = @countries ||= Country.order(:name).pluck(:name, :currency_code)
  def departments = @departments ||= Department.order(:name).pluck(:name)
  def job_titles = @job_titles ||= JobTitle.order(:name).pluck(:name)

  def rows
    return [] if [ countries, departments, job_titles ].any?(&:empty?)

    PEOPLE.each_with_index.map do |(name, salary), index|
      country, currency = countries[index % countries.size]
      [
        nil, name, "#{name.parameterize(separator: ".")}@example.com", country, currency, salary,
        departments[index % departments.size], job_titles[index % job_titles.size], "full_time", "active", Date.current, nil
      ]
    end
  end

  def allowed_values
    columns = [ countries.map(&:first), countries.map(&:last), departments, job_titles, Employee::EMPLOYMENT_TYPES, Employee::STATUSES ]
    Array.new(columns.map(&:size).max) { |index| columns.map { |column| column[index] } }
  end
end
