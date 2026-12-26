# Stops one visitor or user from slowing the app down for everyone else.
# Counts are kept by each server process. Use a shared store such as Redis when there are several.
module RequestLimits
  extend ActiveSupport::Concern

  PER_ADDRESS = 300
  SLOW_ACTIONS_PER_USER = 10

  included do
    rate_limit to: PER_ADDRESS, within: 1.minute, scope: "api", with: :refuse_too_many,
      if: -> { request.path.start_with?("/api/") }
  end

  class_methods do
    # For uploads, exports and raises. They share one limit for each user.
    def limit_slow_actions(**options)
      rate_limit to: SLOW_ACTIONS_PER_USER, within: 1.minute, scope: "slow", name: "slow",
        by: -> { current_user.id }, with: :refuse_too_many, **options
    end
  end

  private

  def refuse_too_many
    render_error("Too many requests. Please try again in a minute.", status: :too_many_requests)
  end
end
