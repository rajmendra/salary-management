# Adds actions to the audit log. Call it in the same transaction as the change,
# so that neither can be saved without the other.
module Auditing
  private

  def audit(action, user: current_user, employee: nil, **details)
    AuditEvent.create!(entry(action, user:, employee:, details:))
  end

  # Many entries in one statement, for changes made by a file.
  def audit_all(entries)
    AuditEvent.insert_all!(entries.map { |action, employee, details| entry(action, employee:, details:) }) if entries.any?
  end

  def entry(action, employee:, details:, user: current_user)
    {
      action:, user_id: user.id, user_name: user.name, employee_id: employee&.id, employee_name: employee&.full_name,
      details:, ip_address: request.remote_ip, created_at: Time.current
    }
  end
end
