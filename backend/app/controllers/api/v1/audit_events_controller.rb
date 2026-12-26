# The audit log, newest first. There is no way to change or delete an entry.
class Api::V1::AuditEventsController < ApplicationController
  PER_PAGE = 50

  def index
    page = params.fetch(:page, 1).to_i.clamp(1, 1_000_000)
    events = AuditEvent.where(params.permit(:user_id, :action_name, :employee_id).to_h.compact_blank.transform_keys("action_name" => "action"))

    render json: {
      audit_events: events.order(id: :desc).limit(PER_PAGE).offset((page - 1) * PER_PAGE).map { |event| event_json(event) },
      meta: { total: events.count, page:, per_page: PER_PAGE },
      users: User.order(:name).as_json(only: %i[ id name ]),
      actions: AuditEvent::ACTIONS
    }
  end

  private

  def event_json(event)
    event.slice(:id, :user_name, :action, :employee_id, :employee_name, :details, :ip_address, :created_at)
  end
end
