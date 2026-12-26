# One action by an HR user. Rows are only ever added.
class AuditEvent < ApplicationRecord
  ACTIONS = %w[
    logged_in login_failed logged_out
    employee_added employee_updated employee_deleted bank_account_added
    pay_raised employees_uploaded employees_exported
  ].freeze

  belongs_to :user, optional: true

  validates :action, inclusion: { in: ACTIONS }

  def readonly? = persisted?

  # The fields an edit has just changed, as { "job_title" => [ "Analyst", "Manager" ] }.
  def self.changes_to(employee)
    employee.saved_changes.except("updated_at").to_h do |field, values|
      association = Employee.reflect_on_all_associations(:belongs_to).find { |a| a.foreign_key == field }
      association ? [ association.name.to_s, values.map { |id| association.klass.find(id).name } ] : [ field, values ]
    end
  end
end
