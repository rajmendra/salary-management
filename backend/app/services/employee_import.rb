# Adds and updates employees from a file.
#
# A row with an employee code updates that person. A row without one adds a new person.
# A column left out of the file is left unchanged. Any error means nothing at all is saved.
class EmployeeImport
  DEFAULT_REASON = "Updated by file upload"
  MAX_ERRORS_SHOWN = 100

  attr_reader :errors

  # One [ action, employee, details ] for each person the file added or changed.
  attr_reader :audit_entries

  def initialize(upload, user:)
    @upload = upload
    @user = user
    @errors = []
    @audit_entries = []
  end

  # Checks every row and saves nothing.
  def preview
    build
    report(saved: false)
  end

  def save!
    Employee.transaction do
      build(lock: true)
      write if errors.empty?
    end
    report(saved: errors.empty?)
  rescue ActiveRecord::RecordNotUnique
    add_error(nil, "Someone else changed these employees at the same time. Please try again.")
    report(saved: false)
  end

  private

  Entry = Data.define(:row, :employee, :old_pay)

  def build(lock: false)
    rows = FileReader.new(@upload).rows
    load_existing(rows, lock:)
    @entries = rows.filter_map { |row| build_entry(row) }
    add_error(nil, "The file has no employees.") if rows.empty?
  rescue FileReader::Unreadable => error
    @entries = []
    add_error(nil, error.message)
  end

  # Everything the rows refer to is loaded up front, so checking a row needs no queries.
  def load_existing(rows, lock:)
    codes = rows.filter_map { |row| row.values[:employee_code]&.to_s }
    emails = rows.filter_map { |row| row.values[:email]&.to_s&.downcase }

    scope = Employee.where(employee_code: codes).order(:id)
    scope = scope.lock if lock
    @employees = scope.preload(:country, :department, :job_title).index_by(&:employee_code)
    @email_owners = Employee.where(email: emails).pluck(:email, :employee_code).to_h
    @lookups = { country: Country, department: Department, job_title: JobTitle }
      .transform_values { |model| model.all.index_by { |record| record.name.downcase } }
    @seen_codes = Set.new
    @seen_emails = Set.new
  end

  def build_entry(row)
    code = row.values[:employee_code]&.to_s
    employee = code ? @employees[code] : Employee.new
    return add_error(row, "No employee has the code #{code}") unless employee
    return add_error(row, "#{code} appears more than once in the file") if code && !@seen_codes.add?(code)

    old_pay = [ employee.salary, employee.country&.currency_code ]
    problems = assign(employee, row.values) + check(employee, row.values)
    problems.each { |problem| add_error(row, problem) }
    Entry.new(row:, employee:, old_pay:) if problems.empty?
  end

  def assign(employee, values)
    employee.email_checked = true
    values.slice(:full_name, :email, :salary, :employment_type, :status, :hired_on).each do |name, value|
      employee.public_send("#{name}=", clean(name, value))
    end

    @lookups.filter_map do |name, records|
      next unless values.key?(name)
      next "#{EmployeeSheet::COLUMNS[name]} is missing" if values[name].nil?

      record = records[values[name].to_s.downcase]
      next "#{EmployeeSheet::COLUMNS[name]} not found: #{values[name]}" unless record
      employee.public_send("#{name}=", record)
      nil
    end
  end

  def clean(name, value)
    case name
    when :salary then value.to_s.delete(",")
    when :employment_type, :status then value.to_s.downcase.tr(" ", "_")
    else value
    end
  end

  def check(employee, values)
    employee.validate
    # A name that was not found is already reported, so skip the "must exist" error it causes.
    problems = employee.errors.reject { |error| @lookups.key?(error.attribute) && values.key?(error.attribute) }.map(&:full_message)

    currency = values[:currency]
    if currency && employee.country && currency.to_s.upcase != employee.country.currency_code
      problems << "Currency is #{currency}, but #{employee.country.name} pays in #{employee.country.currency_code}"
    end

    problems << "Email is already used by another employee" if email_taken?(employee)
    problems << "Reason for salary change is too long" if values[:reason].to_s.length > 200
    problems
  end

  def email_taken?(employee)
    return false if employee.email.blank?

    owner = @email_owners[employee.email]
    !@seen_emails.add?(employee.email) || (owner && owner != employee.employee_code)
  end

  def additions = @entries.select { |entry| entry.employee.new_record? }
  def updates = @entries.select { |entry| entry.employee.persisted? && entry.employee.changed? }
  def pay_changes = updates.reject { |entry| entry.old_pay == pay(entry.employee) }
  def pay(employee) = [ employee.salary, employee.country.currency_code ]

  # A few statements, however many rows the file has.
  def write
    history = pay_changes.map { |entry| history_row(entry) }
    changed, added = updates.map(&:employee), additions.map(&:employee)

    record = AuditRecord.new
    differences = updates.map { |entry| [ :employee_updated, entry.employee, { **record.difference(entry.employee, entry.employee.changes), reason: entry.row.values[:reason] }.compact ] }

    ids = added.any? ? Employee.connection.select_values("SELECT nextval('employees_id_seq') FROM generate_series(1, #{added.size})") : []
    added.zip(ids) { |employee, id| employee.assign_attributes(id:, employee_code: Employee.code_for(id)) }

    Employee.insert_all!(added.map { |employee| columns(employee) }) if added.any?
    Employee.upsert_all(changed.map { |employee| columns(employee) }, unique_by: :id) if changed.any?
    SalaryChange.insert_all!(history) if history.any?

    @audit_entries = added.map { |employee| [ :employee_added, employee, record.snapshot(employee) ] } + differences
  end

  def columns(employee) = employee.attributes.except("created_at", "updated_at")

  def history_row(entry)
    old_salary, old_currency = entry.old_pay
    new_salary, new_currency = pay(entry.employee)
    {
      employee_id: entry.employee.id, old_salary:, old_currency:, new_salary:, new_currency:,
      reason: entry.row.values[:reason] || DEFAULT_REASON, changed_by_id: @user.id, created_at: Time.current
    }
  end

  def add_error(row, message)
    @errors << { row: row&.number, message: }
    nil
  end

  def report(saved:)
    @report ||= {
      added: additions.size, updated: updates.size, salary_changes: pay_changes.size,
      unchanged: @entries.size - additions.size - updates.size
    }
    @report.merge(saved:, error_count: errors.size, errors: errors.first(MAX_ERRORS_SHOWN))
  end
end
