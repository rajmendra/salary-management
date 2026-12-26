# Requires a login for every action. Controllers opt out with allow_unauthenticated.
module Authentication
  extend ActiveSupport::Concern

  included { before_action :require_login }

  class_methods do
    def allow_unauthenticated(**options)
      skip_before_action :require_login, **options
    end
  end

  private

  def require_login
    render_error("Please log in.", status: :unauthorized) unless current_session
  end

  def current_user = current_session&.user

  def current_session
    @current_session ||= Session.active.includes(:user).find_by(id: cookies.signed[:session_id])
  end

  def start_session_for(user)
    @current_session = user.sessions.create!(ip_address: request.remote_ip, user_agent: request.user_agent)
    cookies.signed[:session_id] = {
      value: @current_session.id, httponly: true, same_site: :lax,
      secure: Rails.env.production?, expires: Session::LIFETIME
    }
  end

  def end_session
    current_session&.destroy!
    @current_session = nil
    cookies.delete(:session_id)
  end
end
