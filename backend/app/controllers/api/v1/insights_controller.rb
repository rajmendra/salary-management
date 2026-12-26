class Api::V1::InsightsController < ApplicationController
  before_action :set_insights, except: :countries

  def countries
    render json: { countries: SalaryInsights.headcount_by_country }
  end

  # Every country side by side.
  def overview
    render json: { countries: @insights.by_country, departments: @insights.headcount_by_department }
  end

  def summary
    render json: {
      currency: @country.currency_code,
      summary: @insights.summary,
      distribution: @insights.distribution,
      departments: @insights.by_department
    }
  end

  def job_titles
    render json: { currency: @country.currency_code, job_titles: @insights.by_job_title }
  end

  def outliers
    render json: @insights.outliers
  end

  def overdue_reviews
    render json: @insights.overdue_reviews
  end

  private

  def set_insights
    @country = Country.find(params[:country_id]) if params[:country_id]
    @insights = SalaryInsights.new(@country)
  end
end
