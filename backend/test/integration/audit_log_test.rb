require "test_helper"

class AuditLogTest < ActionDispatch::IntegrationTest
  setup do
    @user = sign_in
    @employee = create_employee(full_name: "Priya Shah", salary: 1_000)
  end

  test "records logging in, failing to log in and logging out" do
    api :delete, "/api/v1/session"
    api :post, "/api/v1/session", params: { email: @user.email, password: "wrong" }
    assert_equal %w[ logged_in logged_out login_failed ], AuditEvent.order(:id).pluck(:action)
    assert_equal [ "Asha HR" ], AuditEvent.distinct.pluck(:user_name)
  end

  test "does not record what was typed when the account does not exist" do
    assert_no_difference("AuditEvent.count") do
      api :post, "/api/v1/session", params: { email: "my-secret-password", password: "x" }
    end
  end

  test "an edit records each changed field in words, with who and from where" do
    api :patch, "/api/v1/employees/#{@employee.id}",
      params: { employee: { salary: 1_200, department_id: department("Sales").id }, salary_change_reason: "Promotion" }

    event = last_event("employee_updated")
    assert_equal [ "Asha HR", "Priya Shah", "127.0.0.1" ], event.values_at("user_name", "employee_name", "ip_address")
    assert_equal({ "salary" => [ "1000.0", "1200.0" ], "department" => [ "Engineering", "Sales" ] }, event.dig("details", "changes"))
    assert_equal [ [ "INR", "INR" ], "Promotion" ], event["details"].values_at("currencies", "reason")
  end

  test "an edit that changes nothing, or is refused, leaves no entry" do
    assert_no_difference("AuditEvent.count") do
      api :patch, "/api/v1/employees/#{@employee.id}", params: { employee: { full_name: "Priya Shah" } }
      api :patch, "/api/v1/employees/#{@employee.id}", params: { employee: { salary: 5 } }
      assert_response :unprocessable_content
    end
  end

  test "an edit to every field records every field" do
    api :patch, "/api/v1/employees/#{@employee.id}", params: { salary_change_reason: "Reorganisation", employee: {
      full_name: "Priya Rao", email: "rao@example.com", country_id: usa.id, department_id: department("Sales").id, job_title_id: job_title("Analyst").id,
      salary: 90_000, employment_type: "contract", status: "inactive", hired_on: "2024-01-01"
    } }
    assert_equal AuditRecord::FIELDS.map { |field| field.delete_suffix("_id") }.sort, last_event("employee_updated").dig("details", "changes").keys.sort
  end

  test "moving country records the salary too, because the same number is worth something else" do
    api :patch, "/api/v1/employees/#{@employee.id}", params: { employee: { country_id: usa.id }, salary_change_reason: "Relocated" }
    details = last_event("employee_updated")["details"]
    assert_equal %w[ INR USD ], details["currencies"]
    assert_equal({ "country" => [ "India", "United States" ], "salary" => [ "1000.0", "1000.0" ] }, details["changes"])
  end

  test "adding and deleting keep the full record, which outlives the employee" do
    api :post, "/api/v1/employees", params: { employee: employee_attributes(email: "new@example.com").except(:country, :department, :job_title)
      .merge(country_id: country.id, department_id: department.id, job_title_id: job_title.id) }
    api :delete, "/api/v1/employees/#{@employee.id}"

    assert_equal "employee_added", AuditEvent.order(:id).second.action
    deleted = last_event("employee_deleted")
    assert_equal [ "Priya Shah", @employee.employee_code, "INR" ], [ deleted["employee_name"], *deleted["details"].values_at("code", "currency") ]
    assert_equal({
      "full_name" => "Priya Shah", "email" => @employee.email, "country" => "India", "salary" => "1000.0", "department" => "Engineering",
      "job_title" => "Software Engineer", "employment_type" => "full_time", "status" => "active", "hired_on" => "2025-06-01"
    }, deleted.dig("details", "record"))
  end

  test "a group raise is one entry with its size, reason and filters" do
    api :post, "/api/v1/salary_raises", params: { percent: 5, reason: "Yearly review", filters: { country_id: country.id }, expected_headcount: 1 }
    assert_equal({ "headcount" => 1, "percent" => "5.0", "reason" => "Yearly review", "filters" => { "country" => "India" } }, last_event("pay_raised")["details"])
  end

  test "previews and refused raises are not recorded" do
    assert_no_difference("AuditEvent.count") do
      api :post, "/api/v1/salary_raises", params: { percent: 5, reason: "Review" }
      api :post, "/api/v1/salary_raises", params: { percent: 5, reason: "Review", expected_headcount: 99 }
      assert_response :conflict
    end
  end

  test "uploads and exports are recorded" do
    upload "Employee code,Annual salary\n#{@employee.employee_code},1500"
    assert_equal({ "file" => "raises.csv", "added" => 0, "updated" => 1, "salary_changes" => 1 }, last_event("employees_uploaded")["details"])

    api :get, "/api/v1/employees/export", params: { country_id: country.id }
    assert_equal({ "headcount" => 1, "filters" => { "country" => "India" } }, last_event("employees_exported")["details"])
  end

  test "an upload also records what it changed for each person" do
    department("Sales")
    upload <<~CSV
      Employee code,Full name,Email,Country,Annual salary,Department,Job title,Hired on
      #{@employee.employee_code},Priya Shah,#{@employee.email},India,1000,Sales,Software Engineer,2025-06-01
      ,Ben Cole,ben@example.com,India,500,Sales,Software Engineer,2025-06-01
    CSV

    changed = last_event("employee_updated")
    assert_equal [ "Priya Shah", "raises.csv", { "department" => [ "Engineering", "Sales" ] } ], [ changed["employee_name"], *changed["details"].values_at("file", "changes") ]
    assert_equal [ "Ben Cole", "500.0" ], last_event("employee_added").then { |e| [ e["employee_name"], e.dig("details", "record", "salary") ] }
  end

  test "a bank account entry never holds the full number" do
    api :post, "/api/v1/employees/#{@employee.id}/bank_accounts",
      params: { bank_account: { holder_name: "P", bank_name: "Example Bank", bank_code: "EXMP01", account_number: "123456784821" } }
    assert_equal({ "bank" => "Example Bank", "last_four" => "4821" }, last_event("bank_account_added")["details"])
  end

  test "if the entry cannot be saved, neither is the change" do
    AuditEvent.connection.execute("ALTER TABLE audit_events ADD CONSTRAINT broken CHECK (action <> 'employee_deleted')")
    assert_raises(ActiveRecord::StatementInvalid) { api :delete, "/api/v1/employees/#{@employee.id}" }
    assert Employee.exists?(@employee.id)
  end

  test "entries can be filtered and cannot be changed" do
    api :delete, "/api/v1/session"
    sign_in(create_user(name: "Ben HR", email: "ben@example.com"))
    api :get, "/api/v1/audit_events", params: { user_id: @user.id, action_name: "logged_in" }
    assert_equal [ [ "Asha HR", "logged_in" ] ], json["audit_events"].map { |e| e.values_at("user_name", "action") }

    assert_raises(ActiveRecord::ReadOnlyRecord) { AuditEvent.last.update!(user_name: "Someone else") }
    api :delete, "/api/v1/audit_events/#{AuditEvent.last.id}"
    assert_response :not_found
  end

  test "records the visitor's own address, not the proxy's, and ignores a made-up one" do
    [ "49.36.1.2, 162.158.142.63, 10.0.0.1", "1.1.1.1, 49.36.1.2, 162.158.142.63" ].each do |forwarded|
      api :get, "/api/v1/employees/export", headers: { "X-Forwarded-For" => forwarded }
      assert_equal "49.36.1.2", AuditEvent.last.ip_address
    end
  end

  test "needs a login" do
    api :delete, "/api/v1/session"
    api :get, "/api/v1/audit_events"
    assert_response :unauthorized
  end

  private

  def upload(content)
    file = Tempfile.new([ "people", ".csv" ]).tap { |f| f.write(content); f.rewind }
    post "/api/v1/employee_imports", params: { save: true, file: Rack::Test::UploadedFile.new(file.path, nil, original_filename: "raises.csv") },
      headers: ApiHelpers::CLIENT_HEADERS
    assert_response :created
  end

  def last_event(action)
    api :get, "/api/v1/audit_events", params: { action_name: action }
    json["audit_events"].first
  end
end
