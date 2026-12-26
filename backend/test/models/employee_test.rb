require "test_helper"

class EmployeeTest < ActiveSupport::TestCase
  test "gets a unique code from the database sequence" do
    first, second = create_employees(100, 200)
    assert_match(/\AEMP\d{6}\z/, first.employee_code)
    assert_not_equal first.employee_code, second.employee_code
  end

  test "keeps salary exact" do
    assert_equal BigDecimal("0.10") + BigDecimal("0.20"), create_employee(salary: "0.30").reload.salary
  end

  test "rejects a salary of zero or less, or one that is not a number" do
    [ 0, -1, "abc", nil ].each do |salary|
      assert_not Employee.new(employee_attributes(salary:)).valid?, "#{salary.inspect} should be invalid"
    end
  end

  test "requires name, email, country, department, job title and hire date" do
    employee = Employee.new
    employee.valid?
    assert_equal %i[ country department email full_name hired_on job_title salary ], employee.errors.attribute_names.uniq.sort
  end

  test "treats emails that differ only by case as the same" do
    create_employee(email: "sam@example.com")
    assert_not Employee.new(employee_attributes(email: "SAM@example.com")).valid?
  end

  test "tidies spaces in names" do
    assert_equal "Sam Lee", create_employee(full_name: "  Sam   Lee ").full_name
  end
end
