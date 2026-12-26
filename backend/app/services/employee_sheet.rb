# The Excel layout shared by the export, the sample file and the upload,
# so a file made by the app can always be edited and uploaded again.
module EmployeeSheet
  COLUMNS = {
    employee_code: "Employee code",
    full_name: "Full name",
    email: "Email",
    country: "Country",
    currency: "Currency",
    salary: "Annual salary",
    department: "Department",
    job_title: "Job title",
    employment_type: "Employment type",
    status: "Status",
    hired_on: "Hired on",
    reason: "Reason for salary change"
  }.freeze

  MAX_ROWS = 10_000

  # Builds a workbook with one row per employee. A block can add more sheets, which uploads ignore.
  def self.to_xlsx(rows)
    # A name such as "=HYPERLINK(...)" must stay text and never run as a formula.
    package = Axlsx::Package.new(escape_formulas: true)
    styles = package.workbook.styles
    formats = { salary: styles.add_style(format_code: "#,##0.00"), hired_on: styles.add_style(format_code: "yyyy-mm-dd") }
    heading = styles.add_style(b: true)

    package.workbook.add_worksheet(name: "Employees") do |sheet|
      sheet.add_row COLUMNS.values, style: heading
      types = COLUMNS.keys.map { |key| { salary: :float, hired_on: :date }.fetch(key, :string) }
      rows.each { |row| sheet.add_row row, style: COLUMNS.keys.map { |key| formats[key] }, types: }
    end
    yield package.workbook, heading if block_given?
    package.to_stream.read
  end
end
