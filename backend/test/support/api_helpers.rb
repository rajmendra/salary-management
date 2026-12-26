module ApiHelpers
  PASSWORD = "correct-horse-battery"

  # The header the UI sends with every request. See ApplicationController.
  CLIENT_HEADERS = { "X-Requested-With" => "XMLHttpRequest" }.freeze

  def create_user(**attributes)
    User.create!({ name: "Asha HR", email: "asha@example.com", password: PASSWORD }.merge(attributes))
  end

  def sign_in(user = create_user)
    api :post, "/api/v1/session", params: { email: user.email, password: PASSWORD }
    assert_response :created
    user
  end

  def api(method, path, params: nil, headers: {}, **options)
    as = method == :get ? nil : :json
    public_send(method, path, params:, headers: CLIENT_HEADERS.merge(headers), as:, **options)
  end

  def json = response.parsed_body
end
