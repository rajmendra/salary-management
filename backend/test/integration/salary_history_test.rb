require "test_helper"

class SalaryHistoryTest < ActionDispatch::IntegrationTest
  setup do
    @user = sign_in
    @employee = create_employee(salary: 1_000)
  end

  test "records who changed a salary, why, and both amounts" do
    update({ salary: 1_200 }, reason: "Promotion")

    change = json.dig("employee", "salary_changes").sole
    assert_equal [ "1000.0", "1200.0", "INR", "Promotion", "Asha HR" ],
      change.values_at("old_salary", "new_salary", "new_currency", "reason", "changed_by")
  end

  test "a salary change without a reason saves nothing" do
    update({ salary: 1_200, full_name: "Changed" })
    assert_response :unprocessable_content
    assert_includes json["fields"].keys, "salary_change_reason"
    assert_equal 1_000, @employee.reload.salary
    assert_not_equal "Changed", @employee.full_name
  end

  test "other edits need no reason and leave no history" do
    update({ full_name: "New Name", salary: "1000.00" })
    assert_response :success
    assert_empty json.dig("employee", "salary_changes")
  end

  test "moving to another currency is a pay change even when the number is the same" do
    update({ country_id: usa.id }, reason: "Relocated")
    assert_equal %w[ INR USD ], json.dig("employee", "salary_changes", 0).values_at("old_currency", "new_currency")
  end

  test "deleting an employee removes their history" do
    update({ salary: 1_200 }, reason: "Raise")
    api :delete, "/api/v1/employees/#{@employee.id}"
    assert_equal 0, SalaryChange.count
  end

  test "history cannot be rewritten" do
    update({ salary: 1_200 }, reason: "Raise")
    assert_raises(ActiveRecord::ReadOnlyRecord) { SalaryChange.last.update!(reason: "Other") }
  end

  private

  def update(employee, reason: nil)
    api :patch, "/api/v1/employees/#{@employee.id}", params: { employee:, salary_change_reason: reason }
  end
end
