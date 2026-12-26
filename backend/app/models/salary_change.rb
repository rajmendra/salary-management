# One past change to someone's pay. Rows are only ever added.
class SalaryChange < ApplicationRecord
  belongs_to :employee
  belongs_to :changed_by, class_name: "User", optional: true

  validates :reason, presence: true, length: { maximum: 200 }

  def readonly? = persisted?
end
