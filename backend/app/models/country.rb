# Each country pays in one currency. Amounts from different countries are never combined.
class Country < ApplicationRecord
  has_many :employees, dependent: :restrict_with_error

  validates :name, presence: true, uniqueness: true
  validates :code, format: { with: /\A[A-Z]{2}\z/ }, uniqueness: true
  validates :currency_code, format: { with: /\A[A-Z]{3}\z/ }
end
