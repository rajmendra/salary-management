# Uploads are checked first. The UI sends the same file again with save=true to keep it.
class Api::V1::EmployeeImportsController < ApplicationController
  limit_slow_actions only: :create

  def sample
    send_data EmployeeSample.new.to_xlsx, filename: "employees-sample.xlsx",
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  end

  def create
    file = params.require(:file)
    import = EmployeeImport.new(file, user: current_user)
    return render json: import.preview unless params[:save] == "true"

    report = Employee.transaction do
      import.save!.tap do |result|
        next unless result[:saved]

        audit_all(import.audit_entries.map { |action, employee, details| [ action, employee, details.merge(file: file.original_filename) ] })
        audit(:employees_uploaded, file: file.original_filename, **result.slice(:added, :updated, :salary_changes))
      end
    end
    render json: report, status: report[:saved] ? :created : :unprocessable_content
  end
end
