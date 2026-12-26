require "test_helper"

class UiTest < ActionDispatch::IntegrationTest
  test "page addresses belong to the UI, but unknown API addresses do not" do
    get "/employees/7", headers: { "Accept" => "text/html" }
    assert_equal "ui", @controller.controller_name

    get "/api/v1/unknown", headers: { "Accept" => "text/html" }
    assert_response :not_found
  end
end
