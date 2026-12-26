class Api::V1::EmployeesController < ApplicationController
  before_action :set_employee, only: %i[ show update destroy ]

  def index
    search = EmployeeSearch.new(search_params)
    return render_error("Invalid search.", fields: search.errors.to_hash) unless search.valid?

    render json: {
      employees: search.results.map { |employee| EmployeeSerializer.summary(employee) },
      meta: { total: search.total, page: search.page, per_page: search.per_page }
    }
  end

  def export
    employees = EmployeeSearch.new(search_params).filtered
    if employees.count > EmployeeSheet::MAX_ROWS
      return render_error("Filter to #{EmployeeSheet::MAX_ROWS} employees or fewer to export them.")
    end

    send_data EmployeeExport.new(employees).to_xlsx, filename: "employees-#{Date.current}.xlsx",
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  end

  def show
    render_employee
  end

  def create
    @employee = Employee.create!(employee_params)
    render_employee(status: :created)
  end

  def update
    EmployeeUpdate.call(@employee, employee_params, user: current_user, reason: params[:salary_change_reason])
    render_employee
  end

  def destroy
    @employee.destroy!
    head :no_content
  end

  private

  def set_employee
    @employee = Employee.find(params[:id])
  end

  def render_employee(status: :ok)
    render json: { employee: EmployeeSerializer.detail(@employee) }, status:
  end

  def search_params
    params.permit(*EmployeeSearch.attribute_names)
  end

  def employee_params
    params.expect(employee: %i[
      full_name email country_id department_id job_title_id salary employment_type status hired_on
    ])
  end
end
