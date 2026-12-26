require "test_helper"

class SalaryRaisesTest < ActionDispatch::IntegrationTest
  setup { sign_in }

  test "previews totals for each currency without saving" do
    create_employees(1_000, 2_000)
    create_employee(salary: 500, country: usa)
    raise_pay(percent: 10)

    assert_equal 3, json["headcount"]
    assert_equal [ [ "INR", "3000.0", "3300.0" ], [ "USD", "500.0", "550.0" ] ], json["totals"].map { |t| t.values_at("currency", "before", "after") }
    assert_equal 0, SalaryChange.count
  end

  test "the preview says how many matching people are inactive and so left out" do
    create_employees(1_000, 2_000)
    create_employee(status: "inactive")
    create_employee(status: "inactive", country: usa)
    raise_pay(percent: 10, filters: { country_id: country.id })
    assert_equal [ 2, 1 ], json.values_at("headcount", "inactive")
  end

  test "raises pay for matching active employees and writes their history" do
    raised = create_employee(salary: "1000.55", department: department("Sales"))
    others = [ create_employee(salary: 1_000), create_employee(salary: 1_000, department: department("Sales"), status: "inactive") ]
    raise_pay(percent: "3.5", filters: { department_id: department("Sales").id }, expected_headcount: 1)

    assert_response :created
    assert_equal BigDecimal("1035.57"), raised.reload.salary
    assert_equal [ 1_000, 1_000 ], others.map { |e| e.reload.salary }
    assert_equal [ BigDecimal("1000.55"), BigDecimal("1035.57"), "Yearly review" ], raised.salary_changes.sole.values_at(:old_salary, :new_salary, :reason)
  end

  test "saves nothing when the selection has changed since the preview" do
    employee = create_employee(salary: 1_000)
    raise_pay(percent: 10, expected_headcount: 5)

    assert_response :conflict
    assert_equal 1_000, employee.reload.salary
    assert_equal 0, SalaryChange.count
  end

  test "refuses a percentage that is zero, negative, too large or not a number" do
    [ 0, -5, 51, "abc", nil ].each do |percent|
      raise_pay(percent:)
      assert_response :unprocessable_content
    end
  end

  private

  def raise_pay(percent:, filters: {}, reason: "Yearly review", **rest)
    api :post, "/api/v1/salary_raises", params: { percent:, filters:, reason:, **rest }
  end
end
