require "test_helper"

class SessionTest < ActionDispatch::IntegrationTest
  test "logs in with the right password and returns the user without secrets" do
    create_user
    api :post, "/api/v1/session", params: { email: " ASHA@example.com ", password: PASSWORD }

    assert_response :created
    assert_equal({ "name" => "Asha HR", "email" => "asha@example.com" }, json["user"])
  end

  test "sets a cookie that scripts cannot read" do
    sign_in
    assert_match(/httponly/i, response.headers["Set-Cookie"].to_s)
    assert_match(/samesite=lax/i, response.headers["Set-Cookie"].to_s)
  end

  test "gives the same answer for a wrong password and an unknown email" do
    create_user
    answers = [ "asha@example.com", "nobody@example.com" ].map do |email|
      api :post, "/api/v1/session", params: { email:, password: "wrong" }
      [ response.status, json ]
    end

    assert_equal 401, answers.first.first
    assert_equal answers.first, answers.last
  end

  test "returns the current user while logged in and 401 otherwise" do
    api :get, "/api/v1/session"
    assert_response :unauthorized

    sign_in
    api :get, "/api/v1/session"
    assert_response :success
    assert_equal "asha@example.com", json.dig("user", "email")
  end

  test "logging out ends the session on the server, so an old cookie stops working" do
    sign_in
    old_cookie = cookies[:session_id]
    api :delete, "/api/v1/session"
    assert_response :no_content

    cookies[:session_id] = old_cookie
    api :get, "/api/v1/session"
    assert_response :unauthorized
  end

  test "a session expires" do
    sign_in
    travel Session::LIFETIME + 1.minute
    api :get, "/api/v1/session"
    assert_response :unauthorized
  end

  test "blocks further attempts after too many logins" do
    create_user
    10.times { api :post, "/api/v1/session", params: { email: "asha@example.com", password: "wrong" } }
    api :post, "/api/v1/session", params: { email: "asha@example.com", password: PASSWORD }
    assert_response :too_many_requests
  end

  test "refuses a change that does not come from our own UI" do
    create_user
    post "/api/v1/session", params: { email: "asha@example.com", password: PASSWORD }, as: :json
    assert_response :forbidden
  end
end
