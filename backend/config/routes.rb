Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :session, only: %i[ show create destroy ]
      resource :reference_data, only: :show, controller: "reference_data"
      resources :employees, only: %i[ index show create update destroy ]
    end
  end
end
