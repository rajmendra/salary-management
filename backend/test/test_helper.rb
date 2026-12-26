if ENV["COVERAGE"]
  require "simplecov"
  SimpleCov.start "rails" do
    enable_coverage :branch
    minimum_coverage line: 95
  end
end

ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

module ActiveSupport
  class TestCase
    include ActiveSupport::Testing::TimeHelpers

    # Tests share one fixed day, so results never depend on when they run.
    TODAY = Date.new(2026, 1, 15)
    setup do
      travel_to TODAY.noon
      Rails.cache.clear
    end
  end
end

require_relative "support/api_helpers"

class ActionDispatch::IntegrationTest
  include ApiHelpers
end
