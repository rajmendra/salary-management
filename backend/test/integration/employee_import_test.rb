require "test_helper"

class EmployeeImportTest < ActionDispatch::IntegrationTest
  NEW_HEADINGS = "Full name,Email,Country,Annual salary,Department,Job title,Hired on"

  setup do
    sign_in
    country && department && job_title
  end

  test "a preview counts what would happen and saves nothing" do
    employee = create_employee(salary: 1_000)
    same = create_employee(salary: 5_000)
    upload "Employee code,Annual salary\n#{employee.employee_code},1500\n#{same.employee_code},5000"

    assert_equal [ 0, 1, 1, 1, false ], json.values_at("added", "updated", "salary_changes", "unchanged", "saved")
    assert_equal 1_000, employee.reload.salary
  end

  test "adds new people and updates existing ones, with history" do
    employee = create_employee(full_name: "Keep Me", salary: 1_000)
    upload <<~CSV, save: true
      Employee code,Full name,Email,Country,Annual salary,Department,Job title,Hired on,Reason for salary change
      #{employee.employee_code},Keep Me,#{employee.email},India,"1,500.50",Engineering,Software Engineer,2025-06-01,Promotion
      ,New Person,new@example.com,india,2000,engineering,software engineer,2025-12-01,
    CSV

    assert_response :created
    assert_equal BigDecimal("1500.50"), employee.reload.salary
    assert_equal [ 1_000, "Promotion", "Asha HR" ], employee.salary_changes.sole.then { |c| [ c.old_salary, c.reason, c.changed_by.name ] }

    added = Employee.find_by!(email: "new@example.com")
    assert_equal Employee.code_for(added.id), added.employee_code
    assert_equal "active", added.status
  end

  test "one bad row stops the whole file and names the row" do
    employee = create_employee(salary: 1_000)
    upload "Employee code,Annual salary\n#{employee.employee_code},1500\nEMP999999,2000\n#{employee.employee_code},9", save: true

    assert_response :unprocessable_content
    assert_equal [ [ 3, "No employee has the code EMP999999" ], [ 4, "#{employee.employee_code} appears more than once in the file" ] ],
      json["errors"].map(&:values)
    assert_equal 1_000, employee.reload.salary
  end

  test "explains unknown names, bad values, repeated emails and the wrong currency" do
    create_employee(email: "taken@example.com")
    upload <<~CSV
      Full name,Email,Country,Currency,Annual salary,Department,Job title,Hired on
      A,a@example.com,Atlantis,INR,100,Engineering,Software Engineer,2025-01-01
      B,b@example.com,India,INR,-5,Engineering,Software Engineer,2025-01-01
      C,taken@example.com,India,INR,100,Engineering,Software Engineer,2025-01-01
      D,d@example.com,India,USD,100,Engineering,Software Engineer,2025-01-01
      E,e@example.com,India,INR,100,Engineering,Software Engineer,not a date
    CSV

    assert_equal [
      [ 2, "Country not found: Atlantis" ], [ 3, "Salary must be greater than 0" ], [ 4, "Email is already used by another employee" ],
      [ 5, "Currency is USD, but India pays in INR" ], [ 6, "Hired on can't be blank" ]
    ], json["errors"].map(&:values)
  end

  test "refuses two new people with the same email" do
    upload "#{NEW_HEADINGS}\nA,same@example.com,India,1,Engineering,Software Engineer,2025-01-01\nB,SAME@example.com,India,1,Engineering,Software Engineer,2025-01-01"
    assert_equal [ 3 ], json["errors"].map { |e| e["row"] }
  end

  test "an exported file can be uploaded again with no changes" do
    create_employee(full_name: "=1+1", salary: "1234.56")
    create_employee(country: usa, status: "inactive", employment_type: "part_time")
    api :get, "/api/v1/employees/export"
    assert_response :success

    upload_file response.body, "employees.xlsx"
    assert_equal [ 0, 0, 2, 0 ], json.values_at("added", "updated", "unchanged", "error_count"), json["errors"].to_s
  end

  test "the sample file uses the export's columns and can be uploaded as it is" do
    api :get, "/api/v1/employee_imports/sample"
    assert_response :success
    sample = Roo::Spreadsheet.open(StringIO.new(response.body), extension: :xlsx)
    assert_equal EmployeeSheet::COLUMNS.values, sample.row(1)

    upload_file response.body, "employees-sample.xlsx", save: true
    assert_equal [ 3, 0, true ], json.values_at("added", "error_count", "saved"), json["errors"].to_s
  end

  test "the sample file explains every column and lists the current choices" do
    usa
    api :get, "/api/v1/employee_imports/sample"
    sample = Roo::Spreadsheet.open(StringIO.new(response.body), extension: :xlsx)

    assert_equal EmployeeSheet::COLUMNS.values, sample.sheet("How to fill in").column(1)[1, EmployeeSheet::COLUMNS.size]
    assert_equal [ "Country", "India", "United States" ], sample.sheet("Allowed values").column(1).compact
  end

  test "export follows the filters" do
    create_employee(full_name: "Only Me", department: department("Sales"))
    create_employee
    api :get, "/api/v1/employees/export", params: { department_id: department("Sales").id }

    sheet = Roo::Spreadsheet.open(StringIO.new(response.body), extension: :xlsx)
    assert_equal [ "Full name", "Only Me" ], sheet.column(2)
  end

  test "refuses files it cannot use" do
    {
      "Name,Pay\nA,1" => "Unknown column: Name, Pay.",
      "Email,Email\na,b" => "A column appears twice: Email.",
      "Full name" => "The file has no employees."
    }.each do |content, message|
      upload content
      assert_equal message, json["errors"].sole["message"]
    end

    upload_file "not a zip", "fake.xlsx"
    assert_match(/could not be read/, json["errors"].sole["message"])
    upload_file "x", "script.exe"
    assert_match(/Choose an .xlsx or .csv/, json["errors"].sole["message"])
  end

  test "needs the same number of queries for one row as for many" do
    queries = [ 1, 20 ].map do |size|
      rows = Array.new(size) { |n| "P#{n},q#{size}-#{n}@example.com,India,100,Engineering,Software Engineer,2025-01-01" }
      count_queries { upload [ NEW_HEADINGS, *rows ].join("\n"), save: true }
    end
    assert_equal queries.first, queries.last
  end

  private

  def upload(content, **options) = upload_file(content, "people.csv", **options)

  def upload_file(content, name, save: false)
    file = Tempfile.new([ "upload", File.extname(name) ], binmode: true).tap { |f| f.write(content); f.rewind }
    post "/api/v1/employee_imports", params: { file: Rack::Test::UploadedFile.new(file.path, nil, true, original_filename: name), save: },
      headers: ApiHelpers::CLIENT_HEADERS
  end

  def count_queries(&)
    count = 0
    ActiveSupport::Notifications.subscribed(->(*, payload) { count += 1 unless payload[:name] == "SCHEMA" }, "sql.active_record", &)
    count
  end
end
