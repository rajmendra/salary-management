require "test_helper"

class InsightsTest < ActionDispatch::IntegrationTest
  setup { sign_in }

  test "returns a country's figures as exact strings with their currency" do
    create_employees("100.10", "200.20")
    api :get, "/api/v1/insights/countries/#{country.id}/summary"

    assert_response :success
    assert_equal "INR", json["currency"]
    assert_equal "150.15", json.dig("summary", "average")
    assert_equal 2, json["distribution"].sum { |b| b["headcount"] }
  end

  test "returns the average salary for a job title in a country" do
    create_employees(100, 300)
    api :get, "/api/v1/insights/countries/#{country.id}/job_titles"
    assert_equal [ "Software Engineer", "200.0" ], json["job_titles"].first.values_at("name", "average")
  end

  test "lists every country, including those with no active employees" do
    create_employee
    create_employee(country: usa, status: "inactive")
    country("Japan", code: "JP", currency: "JPY")

    api :get, "/api/v1/insights/countries"
    assert_equal({ "India" => 1, "Japan" => 0, "United States" => 0 }, json["countries"].to_h { |c| c.values_at("name", "headcount") })
  end

  test "returns outliers" do
    create_employees(100, 100, 100, 100, 300)
    api :get, "/api/v1/insights/countries/#{country.id}/outliers"
    assert_equal 1, json["total"]
  end

  test "returns all countries without a combined pay total" do
    create_employee(salary: 100)
    create_employee(salary: 200, country: usa)
    api :get, "/api/v1/insights/overview"

    assert_response :success
    assert_equal [ %w[ INR 100.0 ], %w[ USD 200.0 ] ], json["countries"].map { |c| c.values_at("currency", "average") }
    assert_equal %w[ countries departments ], json.keys.sort
  end

  test "answers not found for an unknown country and 401 when logged out" do
    api :get, "/api/v1/insights/countries/0/summary"
    assert_response :not_found

    api :delete, "/api/v1/session"
    api :get, "/api/v1/insights/countries/#{country.id}/summary"
    assert_response :unauthorized
  end
end
