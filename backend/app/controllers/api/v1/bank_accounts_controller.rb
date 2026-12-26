class Api::V1::BankAccountsController < ApplicationController
  before_action { @employee = Employee.find(params[:employee_id]) }

  def index
    render_accounts
  end

  # Adds an account and makes it the active one.
  def create
    BankAccount.transaction do
      account = BankAccount.replace_for(@employee, account_params, user: current_user)
      audit(:bank_account_added, employee: @employee, bank: account.bank_name, last_four: account.last_four)
    end
    render_accounts(status: :created)
  end

  private

  def account_params
    params.expect(bank_account: %i[ holder_name bank_name bank_code account_number ])
  end

  # Lists each field by name, so the full number cannot slip into a response.
  def render_accounts(status: :ok)
    accounts = @employee.bank_accounts.includes(:added_by).map do |account|
      account.slice(:id, :holder_name, :bank_name, :bank_code, :last_four, :active, :created_at).merge(added_by: account.added_by&.name)
    end
    render json: { bank_accounts: accounts }, status:
  end
end
