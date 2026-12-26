require "test_helper"
require "seeder"

class SeederTest < ActiveSupport::TestCase
  test "creates valid employees with names taken from both files" do
    Seeder.new(count: 60).run

    first_names, last_names = %w[ first_names last_names ].map { |f| Seeder::NAMES.join("#{f}.txt").readlines(chomp: true) }
    assert_equal 60, Employee.count
    Employee.includes(:country, :department, :job_title).each do |employee|
      assert employee.valid?, employee.errors.full_messages.to_sentence
      first, last = employee.full_name.split
      assert_includes first_names, first
      assert_includes last_names, last
    end
  end

  test "running it again gives the same data instead of adding more" do
    snapshot = -> { Employee.order(:id).pluck(:id, :full_name, :salary, :hired_on) }
    Seeder.new(count: 30).run
    before = snapshot.call
    Seeder.new(count: 30).run
    assert_equal before, snapshot.call
  end

  test "every generated raise ends at the current salary, after the hire date" do
    Seeder.new(count: 60).run
    assert SalaryChange.exists?
    SalaryChange.includes(:employee).each do |change|
      assert_equal change.employee.salary, change.new_salary
      assert_operator change.old_salary, :<, change.new_salary
      assert_operator change.created_at.to_date, :>, change.employee.hired_on
    end
  end

  test "new employees can be added after seeding" do
    Seeder.new(count: 5).run
    assert_equal "EMP000006", create_employee.employee_code
  end

  test "resets the demo login without creating a second one" do
    2.times { Seeder.create_demo_user("demo-password-123") }
    assert_equal 1, User.count
  end
end
