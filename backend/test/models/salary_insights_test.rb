require "test_helper"

class SalaryInsightsTest < ActiveSupport::TestCase
  test "summarises active salaries in one country" do
    create_employees(100, 200, 600)
    create_employee(salary: 9_999, status: "inactive")
    create_employee(salary: 5_000, country: usa)

    summary = SalaryInsights.new(country).summary

    assert_equal 3, summary[:headcount]
    assert_equal [ 100, 600, 300, 200 ], summary.values_at(:minimum, :maximum, :average, :median)
    assert_equal 75, summary[:monthly_cost]
  end

  test "the median of an even group is the middle of the two central salaries" do
    create_employees(100, 200, 400, 1_000)
    assert_equal 300, SalaryInsights.new(country).summary[:median]
  end

  test "an empty country has no figures rather than zeros" do
    summary = SalaryInsights.new(country).summary
    assert_equal 0, summary[:headcount]
    assert_nil summary[:average]
  end

  test "gives figures for each job title, limited to the country" do
    create_employees(100, 300, job_title: job_title("Analyst"))
    create_employee(salary: 900, job_title: job_title("Manager"))
    create_employee(salary: 50_000, job_title: job_title("Analyst"), country: usa)

    rows = SalaryInsights.new(country).by_job_title
    assert_equal [ [ "Analyst", 2, 200 ], [ "Manager", 1, 900 ] ], rows.map { |r| r.values_at(:name, :headcount, :average) }
  end

  test "gives headcount and monthly cost for each department" do
    create_employees(1_200, 2_400, department: department("Sales"))
    create_employee(salary: 12_000, department: department("Finance"))

    rows = SalaryInsights.new(country).by_department
    assert_equal [ [ "Finance", 1, 1_000 ], [ "Sales", 2, 300 ] ], rows.map { |r| r.values_at(:name, :headcount, :monthly_cost) }
  end

  test "distribution covers every salary once, including the highest" do
    create_employees(*(1..20).map { |n| n * 100 })
    buckets = SalaryInsights.new(country).distribution(buckets: 4)

    assert_equal 4, buckets.size
    assert_equal 20, buckets.sum { |b| b[:headcount] }
    assert_equal [ 100, 2_000 ], [ buckets.first[:from], buckets.last[:to] ]
  end

  test "distribution shows empty ranges and copes with identical salaries" do
    create_employees(100, 100, 1_000)
    assert_equal [ 2, 0, 1 ], SalaryInsights.new(country).distribution(buckets: 3).map { |b| b[:headcount] }

    create_employees(500, 500, country: usa)
    assert_equal [ 2 ], SalaryInsights.new(usa).distribution.map { |b| b[:headcount] }
  end

  test "flags people more than 25% from the median of their job title" do
    create_employees(100, 100, 100, 100, 125)
    high = create_employee(salary: 200, full_name: "High")
    low = create_employee(salary: 70, full_name: "Low")

    outliers = SalaryInsights.new(country).outliers
    assert_equal [ high.id, low.id ], outliers[:employees].map { |e| e[:id] }
    assert_equal [ 100, -30 ], outliers[:employees].map { |e| e[:percent_from_median] }
    assert_equal 2, outliers[:total]
  end

  test "does not flag anyone in a group too small to have a meaningful median" do
    create_employees(100, 100, 100, 900)
    assert_empty SalaryInsights.new(country).outliers[:employees]
  end

  test "lists people with no raise for a year, longest wait first" do
    create_employee(full_name: "Raised recently", hired_on: Date.new(2020, 1, 1)).then { |e| change_salary(e, 100, 110, 2.months.ago) }
    create_employee(full_name: "Hired recently", hired_on: Date.new(2025, 6, 1))
    create_employee(full_name: "Raised long ago", hired_on: Date.new(2020, 1, 1)).then { |e| change_salary(e, 100, 110, 2.years.ago) }
    create_employee(full_name: "Only had a cut", hired_on: Date.new(2021, 1, 1)).then { |e| change_salary(e, 110, 100, 1.month.ago) }

    overdue = SalaryInsights.new(country).overdue_reviews
    assert_equal [ "Only had a cut", "Raised long ago" ], overdue[:employees].map { |e| e[:full_name] }
    assert_equal 2, overdue[:total]
  end

  test "all countries stay side by side, each in its own currency" do
    create_employees(100, 300)
    create_employee(salary: 50, country: usa)
    create_employee(salary: 900, country: usa, status: "inactive")

    rows = SalaryInsights.new.by_country
    assert_equal [ [ "India", "INR", 2, 200 ], [ "United States", "USD", 1, 50 ] ],
      rows.map { |r| r.values_at(:name, :currency, :headcount, :average) }
  end

  test "counts people in a department across countries" do
    create_employee(department: department("Sales"))
    create_employee(department: department("Sales"), country: usa)
    assert_equal [ [ "Sales", 2 ] ], SalaryInsights.new.headcount_by_department.map { |r| r.values_at(:name, :headcount) }
  end

  test "across all countries, people are still compared only with their own country" do
    create_employees(1_000, 1_000, 1_000, 1_000, 1_000)
    create_employees(10, 10, 10, 10, country: usa)
    high = create_employee(salary: 20, country: usa)

    outliers = SalaryInsights.new.outliers
    assert_equal [ [ high.id, "United States", "USD", 100 ] ],
      outliers[:employees].map { |e| e.values_at(:id, :country, :currency, :percent_from_median) }
  end

  test "overdue reviews cover all countries when none is chosen" do
    create_employee(hired_on: Date.new(2020, 1, 1))
    create_employee(hired_on: Date.new(2021, 1, 1), country: usa)
    assert_equal [ "India", "United States" ], SalaryInsights.new.overdue_reviews[:employees].map { |e| e[:country] }
    assert_equal 1, SalaryInsights.new(usa).overdue_reviews[:total]
  end

  private

  def change_salary(employee, old_salary, new_salary, created_at)
    employee.salary_changes.create!(old_salary:, new_salary:, old_currency: "INR", new_currency: "INR", reason: "Review", created_at:)
  end
end
