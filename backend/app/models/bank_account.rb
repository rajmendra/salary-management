# Where an employee is paid. The full number is encrypted and never leaves the server.
# A change adds a new row and keeps the old one, because swapped bank details are a common fraud.
class BankAccount < ApplicationRecord
  belongs_to :employee
  belongs_to :added_by, class_name: "User", optional: true

  encrypts :account_number

  normalizes :account_number, :bank_code, with: ->(value) { value.gsub(/[\s-]/, "").upcase }

  validates :holder_name, :bank_name, presence: true, length: { maximum: 200 }
  validates :account_number, format: { with: /\A[A-Z0-9]{6,34}\z/, message: "must be 6 to 34 letters and digits" }
  validates :bank_code, format: { with: /\A[A-Z0-9]{4,15}\z/, message: "must be 4 to 15 letters and digits" }

  before_save { self.last_four = account_number.last(4) }

  def self.replace_for(employee, attributes, user:)
    employee.with_lock do
      employee.bank_accounts.where(active: true).update_all(active: false)
      employee.bank_accounts.create!(attributes.merge(added_by: user))
    end
  end
end
