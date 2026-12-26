class Employee < ApplicationRecord
  STATUSES = %w[ active inactive ].freeze
  EMPLOYMENT_TYPES = %w[ full_time part_time contract ].freeze
  MAX_SALARY = 999_999_999_999

  # Set by bulk imports, which check all emails with one query instead of one per row.
  attr_accessor :email_checked

  belongs_to :country
  belongs_to :department
  belongs_to :job_title
  has_many :salary_changes, -> { order(created_at: :desc, id: :desc) }, dependent: :delete_all
  has_many :bank_accounts, -> { order(id: :desc) }, dependent: :delete_all

  normalizes :email, with: ->(email) { email.strip.downcase }
  normalizes :full_name, with: ->(name) { name.squish }

  validates :full_name, presence: true, length: { maximum: 200 }
  validates :email, presence: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :email, uniqueness: true, if: :will_save_change_to_email?, unless: :email_checked
  validates :salary, numericality: { greater_than: 0, less_than_or_equal_to: MAX_SALARY }
  validates :status, inclusion: { in: STATUSES }
  validates :employment_type, inclusion: { in: EMPLOYMENT_TYPES }
  validates :hired_on, presence: true

  before_create :assign_code

  scope :active, -> { where(status: "active") }

  def self.code_for(id) = format("EMP%06d", id)

  private

  # The code comes from the id sequence, so two people can never get the same one.
  def assign_code
    self.id ||= self.class.connection.select_value("SELECT nextval('employees_id_seq')")
    self.employee_code = self.class.code_for(id)
  end
end
