# Writes employees to an Excel file in the layout that EmployeeImport reads.
class EmployeeExport
  def initialize(employees)
    @employees = employees
  end

  def to_xlsx = EmployeeSheet.to_xlsx(rows)

  private

  def rows
    @employees.joins(:country, :department, :job_title).order(:id).pluck(
      :employee_code, :full_name, :email, "countries.name", "countries.currency_code", :salary,
      "departments.name", "job_titles.name", :employment_type, :status, :hired_on
    ).map { |row| row + [ nil ] }
  end
end
