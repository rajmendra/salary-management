require "test_helper"

class RequestLimitsTest < ActionDispatch::IntegrationTest
  test "one address cannot flood the API, even without logging in" do
    RequestLimits::PER_ADDRESS.times { from("49.36.1.2") }
    assert_response :unauthorized

    from("49.36.1.2")
    assert_response :too_many_requests
    assert_match(/try again in a minute/, json["error"])

    from("49.36.1.3")
    assert_response :unauthorized
  end

  test "slow actions share one limit for each user, which resets after a minute" do
    sign_in
    5.times { api :get, "/api/v1/employees/export" }
    5.times { preview_raise }
    assert_response :success

    api :get, "/api/v1/employees/export"
    assert_response :too_many_requests

    travel 61.seconds
    api :get, "/api/v1/employees/export"
    assert_response :success
  end

  test "reaching the slow limit does not block ordinary work or another user" do
    sign_in
    11.times { preview_raise }
    assert_response :too_many_requests
    api :get, "/api/v1/employees"
    assert_response :success

    sign_in(create_user(email: "ben@example.com"))
    preview_raise
    assert_response :success
  end

  test "the page itself is not limited, so people can still see why" do
    (RequestLimits::PER_ADDRESS + 1).times { from("49.36.1.2") }
    get "/employees", headers: { "Accept" => "text/html", "X-Forwarded-For" => "49.36.1.2" }
    assert_not_equal 429, response.status
  end

  private

  def from(address) = api(:get, "/api/v1/session", headers: { "X-Forwarded-For" => address })
  def preview_raise = api(:post, "/api/v1/salary_raises", params: { percent: 5, reason: "Review" })
end
