# Times the main queries. Run with: bin/rails runner script/benchmark.rb
def median_ms(runs = 7)
  yield # Warm the cache first, as a running server would be.
  times = Array.new(runs) do
    started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    yield
    (Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000
  end
  times.sort[runs / 2]
end

country = Country.left_joins(:employees).group(:id).order(Arel.sql("COUNT(*) DESC")).first
insights = SalaryInsights.new(country)
page = ->(**options) { EmployeeSearch.new(**options).then { |search| [ search.results.load, search.total ] } }

checks = {
  "First page of employees" => -> { page.() },
  "Page 300 of employees" => -> { page.(page: 300) },
  "Search by name" => -> { page.(q: "priya sha") },
  "Filter and sort by salary" => -> { page.(country_id: country.id, sort: "salary", direction: "desc") },
  "Country summary" => -> { insights.summary },
  "Salary distribution" => -> { insights.distribution },
  "Job title figures" => -> { insights.by_job_title },
  "Pay outliers" => -> { insights.outliers },
  "Overdue reviews" => -> { insights.overdue_reviews },
  "All countries" => -> { SalaryInsights.new.then { |all| [ all.by_country, all.headcount_by_department ] } },
  "All countries: outliers" => -> { SalaryInsights.new.outliers },
  "All countries: overdue" => -> { SalaryInsights.new.overdue_reviews }
}

puts "#{Employee.count} employees, #{country.name} is the largest country"
# Rails would answer a repeated query from memory, so its query cache must be off here.
ActiveRecord::Base.uncached do
  checks.each { |name, check| puts format("%-28s %8.1f ms", name, median_ms(&check)) }
end
