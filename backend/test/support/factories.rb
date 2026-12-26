# Small builders. Each test states only the values it cares about.
module Factories
  def country(name = "India", code: name[0, 2].upcase, currency: "INR")
    Country.find_or_create_by!(name:) { |c| c.assign_attributes(code:, currency_code: currency) }
  end

  def usa = country("United States", code: "US", currency: "USD")
  def department(name = "Engineering") = Department.find_or_create_by!(name:)
  def job_title(name = "Software Engineer") = JobTitle.find_or_create_by!(name:)

  def employee_attributes(**attributes)
    @employee_number = @employee_number.to_i + 1
    {
      full_name: "Employee #{@employee_number}", email: "employee#{@employee_number}@example.com",
      country: country, department: department, job_title: job_title,
      salary: 1_200_000, hired_on: Date.new(2025, 6, 1)
    }.merge(attributes)
  end

  def create_employee(**attributes) = Employee.create!(employee_attributes(**attributes))

  def create_employees(*salaries, **attributes)
    salaries.map { |salary| create_employee(salary:, **attributes) }
  end
end
