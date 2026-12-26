require "test_helper"

class BankAccountsTest < ActionDispatch::IntegrationTest
  setup do
    sign_in
    @employee = create_employee
  end

  test "shows only the last four digits, in every response" do
    add account_number: "1234 5678 4821"
    assert_response :created
    assert_equal "4821", json.dig("bank_accounts", 0, "last_four")
    assert_no_match(/12345678/, response.body)

    api :get, path
    assert_no_match(/12345678/, response.body)
  end

  test "stores the number encrypted and can still read it" do
    add account_number: "123456784821"
    stored = BankAccount.connection.select_value("SELECT account_number FROM bank_accounts")
    assert_no_match(/12345678/, stored)
    assert_equal "123456784821", BankAccount.sole.account_number
  end

  test "keeps the number out of the logs" do
    filter = ActiveSupport::ParameterFilter.new(Rails.application.config.filter_parameters)
    assert_equal "[FILTERED]", filter.filter("bank_account" => { "account_number" => "1" }).dig("bank_account", "account_number")
  end

  test "a new account replaces the active one and the old one stays on record" do
    add account_number: "111111111111"
    add account_number: "222222222222"
    assert_equal [ [ "2222", true, "Asha HR" ], [ "1111", false, "Asha HR" ] ],
      json["bank_accounts"].map { |a| a.values_at("last_four", "active", "added_by") }
  end

  test "an invalid account leaves the active one in place" do
    add account_number: "111111111111"
    add account_number: "12"
    assert_response :unprocessable_content
    assert_equal "1111", @employee.bank_accounts.find_by!(active: true).last_four
  end

  test "the database itself allows only one active account" do
    add account_number: "111111111111"
    assert_raises(ActiveRecord::RecordNotUnique) { BankAccount.sole.dup.save!(validate: false) }
  end

  private

  def path = "/api/v1/employees/#{@employee.id}/bank_accounts"

  def add(account_number:)
    api :post, path, params: { bank_account: { holder_name: "Asha Rao", bank_name: "Example Bank", bank_code: "EXMP0001234", account_number: } }
  end
end
