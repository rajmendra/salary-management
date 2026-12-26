class CreateSalaryChanges < ActiveRecord::Migration[8.1]
  def change
    create_table :salary_changes do |t|
      t.references :employee, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.references :changed_by, foreign_key: { to_table: :users, on_delete: :nullify }
      t.decimal :old_salary, precision: 14, scale: 2, null: false
      t.decimal :new_salary, precision: 14, scale: 2, null: false
      # Kept here because an employee can move to a country with another currency.
      t.string :old_currency, null: false, limit: 3
      t.string :new_currency, null: false, limit: 3
      t.string :reason, null: false
      t.datetime :created_at, null: false

      t.index %i[ employee_id created_at ]
    end
  end
end
