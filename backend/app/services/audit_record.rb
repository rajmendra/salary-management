# Turns an employee, or an edit to one, into words for the audit log.
# Ids become names, so an entry can still be read after a department is renamed or removed.
class AuditRecord
  FIELDS = %w[ full_name email country_id salary department_id job_title_id employment_type status hired_on ].freeze

  def initialize
    @names = {
      "country_id" => Country.pluck(:id, :name).to_h,
      "department_id" => Department.pluck(:id, :name).to_h,
      "job_title_id" => JobTitle.pluck(:id, :name).to_h
    }
    @currencies = Country.pluck(:id, :currency_code).to_h
  end

  # Everything about the employee now.
  def snapshot(employee)
    values = employee.attributes.slice(*FIELDS)
    { code: employee.employee_code, currency: @currencies[employee.country_id], record: values.to_h { |field, value| in_words(field, value) } }
  end

  # Only what an edit changed, as { "job_title" => [ "Analyst", "Manager" ] }.
  # Takes the edit from the employee's changes, or its saved_changes once it is saved.
  def difference(employee, changes)
    fields = changes.slice(*FIELDS)
    return if fields.empty?

    currencies = (fields["country_id"] || [ employee.country_id ] * 2).map { |id| @currencies[id] }
    # The same number in another currency is a different salary.
    fields["salary"] ||= [ employee.salary ] * 2 if currencies.uniq.many?

    {
      currencies:,
      changes: fields.to_h { |field, (from, to)| [ in_words(field, from).first, [ in_words(field, from).last, in_words(field, to).last ] ] }
    }
  end

  private

  def in_words(field, value)
    @names.key?(field) ? [ field.delete_suffix("_id"), @names[field][value] ] : [ field, value ]
  end
end
