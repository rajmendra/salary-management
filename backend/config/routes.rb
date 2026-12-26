Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :session, only: %i[ show create destroy ]
      resource :reference_data, only: :show, controller: "reference_data"
      resources :employees, only: %i[ index show create update destroy ] do
        get :export, on: :collection
        resources :bank_accounts, only: %i[ index create ]
      end
      resources :employee_imports, only: :create do
        get :sample, on: :collection
      end

      resources :salary_raises, only: :create
      resources :audit_events, only: :index

      get "insights/countries" => "insights#countries"
      scope "insights", controller: :insights do
        get :overview
        get :outliers
        get :overdue_reviews
      end
      scope "insights/countries/:country_id", controller: :insights do
        get :summary
        get :job_titles
        get :outliers
        get :overdue_reviews
      end
    end
  end

  # Every other page address belongs to the React app, which does its own routing.
  get "*path", to: "ui#show", constraints: ->(request) { request.format.html? && !request.path.start_with?("/api/") }
  root "ui#show"
end
