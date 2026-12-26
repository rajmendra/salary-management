class CreateEmployees < ActiveRecord::Migration[8.1]
  def change
    enable_extension "pg_trgm"

    create_table :countries do |t|
      t.string :name, null: false, index: { unique: true }
      t.string :code, null: false, limit: 2, index: { unique: true }
      t.string :currency_code, null: false, limit: 3
    end

    create_table :departments do |t|
      t.string :name, null: false, index: { unique: true }
    end

    create_table :job_titles do |t|
      t.string :name, null: false, index: { unique: true }
    end

    create_table :employees do |t|
      t.string :employee_code, null: false, index: { unique: true }
      t.string :full_name, null: false
      t.string :email, null: false, index: { unique: true }
      t.references :country, null: false, foreign_key: true, index: false
      t.references :department, null: false, foreign_key: true
      t.references :job_title, null: false, foreign_key: true
      t.decimal :salary, precision: 14, scale: 2, null: false
      t.string :employment_type, null: false, default: "full_time"
      t.string :status, null: false, default: "active"
      t.date :hired_on, null: false
      t.timestamps

      t.check_constraint "salary > 0", name: "employees_salary_positive"
      t.check_constraint "status IN ('active', 'inactive')", name: "employees_status_known"

      # Insights read only active employees, so the index holds only those.
      t.index %i[ country_id job_title_id salary ], where: "status = 'active'", name: "index_active_employees_for_insights"
      t.index %i[ country_id full_name ]
      t.index :full_name
      t.index %i[ full_name email employee_code ], using: :gin, name: "index_employees_for_search",
        opclass: { full_name: :gin_trgm_ops, email: :gin_trgm_ops, employee_code: :gin_trgm_ops }
    end
  end
end
