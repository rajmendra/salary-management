# Writes employees to an Excel file in the same layout that EmployeeImport reads.
class EmployeeExport
  def initialize(employees)
    @employees = employees
  end

  def to_xlsx
    # A name such as "=HYPERLINK(...)" must stay text and never run as a formula.
    package = Axlsx::Package.new(escape_formulas: true)
    package.workbook.add_worksheet(name: "Employees") do |sheet|
      date = sheet.styles.add_style(format_code: "yyyy-mm-dd")
      amount = sheet.styles.add_style(format_code: "#,##0.00")
      styles = EmployeeSheet::COLUMNS.keys.map { |key| { salary: amount, hired_on: date }[key] }
      types = EmployeeSheet::COLUMNS.keys.map { |key| { salary: :float, hired_on: :date }.fetch(key, :string) }

      sheet.add_row EmployeeSheet::COLUMNS.values, style: sheet.styles.add_style(b: true)
      rows.each { |row| sheet.add_row row, style: styles, types: }
    end
    package.to_stream.read
  end

  private

  def rows
    @employees.joins(:country, :department, :job_title).order(:id).pluck(
      :employee_code, :full_name, :email, "countries.name", "countries.currency_code", :salary,
      "departments.name", "job_titles.name", :employment_type, :status, :hired_on
    ).map { |row| row + [ nil ] }
  end
end
