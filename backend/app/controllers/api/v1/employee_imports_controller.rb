# Uploads are checked first. The UI sends the same file again with save=true to keep it.
class Api::V1::EmployeeImportsController < ApplicationController
  def create
    import = EmployeeImport.new(params.require(:file), user: current_user)
    return render json: import.preview unless params[:save] == "true"

    report = import.save!
    render json: report, status: report[:saved] ? :created : :unprocessable_content
  end
end
