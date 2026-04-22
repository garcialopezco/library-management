Rails.application.routes.draw do
  mount Rswag::Ui::Engine => "/api-docs"
  mount Rswag::Api::Engine => "/api-docs"

  namespace :api do
    namespace :v1 do
      resources :users, only: [ :create ]
      resources :sessions, only: [ :create ]
      resource :session, only: [ :destroy ]
      resources :books, only: [ :index, :show, :create, :update, :destroy ]
      resources :borrowings, only: [ :index, :show, :create ] do
        resources :returns, only: [ :create ]
      end
      get "dashboard/librarian", to: "dashboards#librarian"
      get "dashboard/member",    to: "dashboards#member"
    end
  end

  get "up" => "rails/health#show", as: :rails_health_check
end
