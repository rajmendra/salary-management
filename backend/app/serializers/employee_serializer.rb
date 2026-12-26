# The JSON shape of an employee. Money is sent as a string to keep it exact.
module EmployeeSerializer
  module_function

  def summary(employee)
    employee.slice(:id, :employee_code, :full_name, :email, :employment_type, :status, :hired_on).merge(
      salary: employee.salary.to_s("F"),
      currency: employee.country.currency_code,
      country: employee.country.slice(:id, :name),
      department: employee.department.slice(:id, :name),
      job_title: employee.job_title.slice(:id, :name)
    )
  end

  def detail(employee)
    summary(employee).merge(
      monthly_salary: (employee.salary / 12).round(2).to_s("F"),
      salary_changes: employee.salary_changes.includes(:changed_by).map { |change| salary_change(change) }
    )
  end

  def salary_change(change)
    change.slice(:id, :old_salary, :new_salary, :old_currency, :new_currency, :reason, :created_at)
      .merge(changed_by: change.changed_by&.name)
  end
end
