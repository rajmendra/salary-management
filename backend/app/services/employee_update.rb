# Saves an edit. If it changes the pay, the history row is saved in the same transaction.
class EmployeeUpdate
  def self.call(...) = new(...).call

  def initialize(employee, attributes, user:, reason: nil)
    @employee = employee
    @attributes = attributes
    @user = user
    @reason = reason
  end

  def call
    # The lock makes sure "old salary" is right even when two people edit at once.
    @employee.with_lock do
      old = pay
      @employee.update!(@attributes)
      record_change(old) if pay != old
    end
    @employee
  end

  private

  def pay = [ @employee.salary, @employee.country.currency_code ]

  def record_change((old_salary, old_currency))
    if @reason.blank?
      @employee.errors.add(:salary_change_reason, "is needed when the salary changes")
      raise ActiveRecord::RecordInvalid, @employee
    end

    new_salary, new_currency = pay
    @employee.salary_changes.create!(old_salary:, old_currency:, new_salary:, new_currency:, reason: @reason, changed_by: @user)
  end
end
