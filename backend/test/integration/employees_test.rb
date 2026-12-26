require "test_helper"

class EmployeesTest < ActionDispatch::IntegrationTest
  setup { sign_in }

  test "every employee action needs a login" do
    employee = create_employee
    api :delete, "/api/v1/session"

    api :get, "/api/v1/employees"
    assert_response :unauthorized
    api :delete, "/api/v1/employees/#{employee.id}"
    assert_response :unauthorized
    assert Employee.exists?(employee.id)
  end

  test "adds an employee" do
    api :post, "/api/v1/employees", params: { employee: {
      full_name: "Priya Shah", email: "priya@example.com", country_id: country.id, department_id: department.id,
      job_title_id: job_title.id, salary: "1200000.50", hired_on: "2025-01-10"
    } }

    assert_response :created
    assert_equal "1200000.5", json.dig("employee", "salary")
    assert_equal "INR", json.dig("employee", "currency")
    assert_equal "100000.04", json.dig("employee", "monthly_salary")
  end

  test "explains which fields are wrong" do
    api :post, "/api/v1/employees", params: { employee: { full_name: "", salary: -5 } }
    assert_response :unprocessable_content
    assert_includes json["fields"].keys, "full_name"
    assert_includes json["fields"].keys, "salary"
  end

  test "shows, edits and deletes an employee" do
    employee = create_employee(full_name: "Old Name")

    api :patch, "/api/v1/employees/#{employee.id}", params: { employee: { full_name: "New Name" } }
    assert_response :success
    api :get, "/api/v1/employees/#{employee.id}"
    assert_equal "New Name", json.dig("employee", "full_name")

    api :delete, "/api/v1/employees/#{employee.id}"
    assert_response :no_content
    api :get, "/api/v1/employees/#{employee.id}"
    assert_response :not_found
  end

  test "ignores an employee code sent by the client" do
    employee = create_employee
    api :patch, "/api/v1/employees/#{employee.id}", params: { employee: { employee_code: "BOSS", full_name: "Sam" } }
    assert_equal employee.employee_code, employee.reload.employee_code
  end

  test "searches by part of the name, email or code, and treats % as plain text" do
    asha = create_employee(full_name: "Asha Rao", email: "a.rao@example.com")
    create_employee(full_name: "Ben Cole", email: "ben@example.com")

    [ "sha r", "A.RAO", asha.employee_code ].each { |q| assert_equal [ "Asha Rao" ], names(q:) }
    assert_empty names(q: "%")
  end

  test "combines filters" do
    create_employee(full_name: "Match", department: department("Sales"))
    create_employee(full_name: "Other country", country: usa, department: department("Sales"))
    create_employee(full_name: "Inactive", department: department("Sales"), status: "inactive")

    assert_equal [ "Match" ], names(country_id: country.id, department_id: department("Sales").id, status: "active")
  end

  test "pages through results in a stable order" do
    5.times { create_employee(full_name: "Same Name") }
    ids = [ 1, 2, 3 ].flat_map do |page|
      api :get, "/api/v1/employees", params: { page:, per_page: 2 }
      json["employees"].map { |e| e["id"] }
    end

    assert_equal Employee.ids.sort, ids
    assert_equal 5, json.dig("meta", "total")
  end

  test "sorts by salary within a country but refuses to across currencies" do
    create_employee(full_name: "Low", salary: 100)
    create_employee(full_name: "High", salary: 900)
    assert_equal %w[ High Low ], names(sort: "salary", direction: "desc", country_id: country.id)

    api :get, "/api/v1/employees", params: { sort: "salary" }
    assert_response :unprocessable_content
  end

  test "sorts by department name" do
    create_employee(full_name: "Zed", department: department("Finance"))
    create_employee(full_name: "Amy", department: department("Sales"))
    assert_equal %w[ Zed Amy ], names(sort: "department")
  end

  test "refuses an unknown sort column or an oversized page" do
    [ { sort: "password; DROP TABLE users" }, { per_page: 5000 }, { page: 0 } ].each do |params|
      api :get, "/api/v1/employees", params: params
      assert_response :unprocessable_content
    end
  end

  test "lists the choices for the dropdowns" do
    country && department && job_title
    api :get, "/api/v1/reference_data"
    assert_equal [ "INR" ], json["countries"].map { |c| c["currency_code"] }
    assert_equal [ "Engineering" ], json["departments"].map { |d| d["name"] }
  end

  private

  def names(**params)
    api :get, "/api/v1/employees", params: params
    json["employees"].map { |e| e["full_name"] }
  end
end
