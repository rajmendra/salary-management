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
end
