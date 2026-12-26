# The choices for every dropdown, loaded once by the UI.
class Api::V1::ReferenceDataController < ApplicationController
  def show
    render json: {
      countries: Country.order(:name).as_json(only: %i[ id name code currency_code ]),
      departments: Department.order(:name).as_json(only: %i[ id name ]),
      job_titles: JobTitle.order(:name).as_json(only: %i[ id name ]),
      employment_types: Employee::EMPLOYMENT_TYPES,
      statuses: Employee::STATUSES
    }
  end
end
