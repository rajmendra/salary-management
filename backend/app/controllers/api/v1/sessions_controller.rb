class Api::V1::SessionsController < ApplicationController
  allow_unauthenticated only: :create

  rate_limit to: 10, within: 3.minutes, only: :create,
    with: -> { render_error("Too many attempts. Try again in a few minutes.", status: :too_many_requests) }

  def show
    render_user(current_user)
  end

  def create
    user = User.authenticate_by(email: params[:email].to_s, password: params[:password].to_s)
    return refuse_login unless user

    start_session_for(user)
    audit(:logged_in)
    render_user(user, status: :created)
  end

  def destroy
    audit(:logged_out)
    end_session
    head :no_content
  end

  private

  # Only attempts on a real account are recorded. Anything else typed there could be a password.
  def refuse_login
    account = User.find_by(email: params[:email].to_s)
    audit(:login_failed, user: account) if account
    render_error("Wrong email or password.", status: :unauthorized)
  end

  def render_user(user, status: :ok)
    render json: { user: user.slice(:name, :email) }, status:
  end
end
