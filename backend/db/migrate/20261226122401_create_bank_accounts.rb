class CreateBankAccounts < ActiveRecord::Migration[8.1]
  def change
    create_table :bank_accounts do |t|
      t.references :employee, null: false, foreign_key: { on_delete: :cascade }
      t.references :added_by, foreign_key: { to_table: :users, on_delete: :nullify }
      t.string :holder_name, null: false
      t.string :bank_name, null: false
      t.string :bank_code, null: false
      t.text :account_number, null: false, comment: "Encrypted"
      t.string :last_four, null: false, limit: 4
      t.boolean :active, null: false, default: true
      t.datetime :created_at, null: false

      t.index :employee_id, unique: true, where: "active", name: "index_one_active_bank_account_per_employee"
    end
  end
end
