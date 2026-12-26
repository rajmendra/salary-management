# Adds actions to the audit log. Call it in the same transaction as the change,
# so that neither can be saved without the other.
module Auditing
  private

  def audit(action, user: current_user, employee: nil, **details)
    AuditEvent.create!(
      action:, user:, user_name: user.name, employee_id: employee&.id, employee_name: employee&.full_name,
      details:, ip_address: request.remote_ip
    )
  end
end
