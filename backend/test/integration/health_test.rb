require "test_helper"

class HealthTest < ActionDispatch::IntegrationTest
  test "reports that the app is up" do
    get "/up"
    assert_response :success
  end
end
