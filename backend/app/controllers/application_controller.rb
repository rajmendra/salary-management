class ApplicationController < ActionController::API
  include ActionController::Cookies
  include RequestLimits
  include Authentication
  include Auditing

  before_action :require_own_client, unless: -> { request.get? || request.head? }

  rescue_from ActiveRecord::RecordNotFound do
    render_error("Not found.", status: :not_found)
  end

  rescue_from ActiveRecord::RecordInvalid do |error|
    render_error("Please check the highlighted fields.", fields: error.record.errors.to_hash)
  end

  rescue_from ActionController::ParameterMissing do |error|
    render_error("Missing parameter: #{error.param}.", status: :bad_request)
  end

  private

  # CSRF protection. Another site can submit a form here with the user's cookie,
  # but a browser will not let it add this header without our permission (CORS).
  def require_own_client
    render_error("Request refused.", status: :forbidden) if request.headers["X-Requested-With"].blank?
  end

  def render_error(message, status: :unprocessable_content, fields: {})
    render json: { error: message, fields: }, status:
  end
end
