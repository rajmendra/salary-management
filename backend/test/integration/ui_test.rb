require "test_helper"

class UiTest < ActionDispatch::IntegrationTest
  test "browsers check for a new version of the page every time, whatever the address" do
    Tempfile.create("index.html") do |file|
      file.write("<div id=root>") && file.flush
      original, UiController.page = UiController.page, Pathname(file.path)

      %w[ / /employees /audit-log ].each do |path|
        get path, headers: { "Accept" => "text/html" }
        assert_equal "<div id=root>", response.body
        assert_equal "no-cache", response.headers["Cache-Control"]
      end
    ensure
      UiController.page = original
    end
  end

  test "the page is not among the public files, which browsers keep for a year" do
    assert_not UiController.page.to_s.start_with?(Rails.public_path.to_s)
  end

  test "page addresses belong to the UI, but unknown API addresses do not" do
    get "/employees/7", headers: { "Accept" => "text/html" }
    assert_equal "ui", @controller.controller_name

    get "/api/v1/unknown", headers: { "Accept" => "text/html" }
    assert_response :not_found
  end
end
