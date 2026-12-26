# Raises pay for everyone matching the employee filters.
# Without expected_headcount this is only a preview.
class Api::V1::SalaryRaisesController < ApplicationController
  limit_slow_actions

  def create
    search = EmployeeSearch.new(params.fetch(:filters, {}).permit(:q, :country_id, :department_id, :job_title_id, :status))
    bulk_raise = BulkRaise.new(scope: search.filtered, percent: params[:percent], reason: params[:reason], user: current_user)
    return render_error("Please check the highlighted fields.", fields: bulk_raise.errors.to_hash) unless bulk_raise.valid?
    return render json: bulk_raise.preview if params[:expected_headcount].blank?

    headcount = Employee.transaction do
      bulk_raise.apply!(expected_headcount: params[:expected_headcount].to_i).tap do |changed|
        audit(:pay_raised, headcount: changed, percent: bulk_raise.percent, reason: bulk_raise.reason, filters: search.filter_names)
      end
    end
    render json: { headcount: }, status: :created
  rescue BulkRaise::SelectionChanged
    render_error("The list of people has changed since the preview. Nothing was saved. Please preview again.", status: :conflict)
  end
end
