# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_26_140530) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "pg_trgm"

  create_table "audit_events", force: :cascade do |t|
    t.bigint "user_id"
    t.string "user_name", null: false
    t.string "action", null: false
    t.bigint "employee_id"
    t.string "employee_name"
    t.jsonb "details", default: {}, null: false
    t.string "ip_address"
    t.datetime "created_at", null: false
    t.index ["action", "id"], name: "index_audit_events_on_action_and_id"
    t.index ["employee_id", "id"], name: "index_audit_events_on_employee_id_and_id"
    t.index ["user_id", "id"], name: "index_audit_events_on_user_id_and_id"
  end

  create_table "bank_accounts", force: :cascade do |t|
    t.bigint "employee_id", null: false
    t.bigint "added_by_id"
    t.string "holder_name", null: false
    t.string "bank_name", null: false
    t.string "bank_code", null: false
    t.text "account_number", null: false, comment: "Encrypted"
    t.string "last_four", limit: 4, null: false
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.index ["added_by_id"], name: "index_bank_accounts_on_added_by_id"
    t.index ["employee_id"], name: "index_bank_accounts_on_employee_id"
    t.index ["employee_id"], name: "index_one_active_bank_account_per_employee", unique: true, where: "active"
  end

  create_table "countries", force: :cascade do |t|
    t.string "name", null: false
    t.string "code", limit: 2, null: false
    t.string "currency_code", limit: 3, null: false
    t.index ["code"], name: "index_countries_on_code", unique: true
    t.index ["name"], name: "index_countries_on_name", unique: true
  end

  create_table "departments", force: :cascade do |t|
    t.string "name", null: false
    t.index ["name"], name: "index_departments_on_name", unique: true
  end

  create_table "employees", force: :cascade do |t|
    t.string "employee_code", null: false
    t.string "full_name", null: false
    t.string "email", null: false
    t.bigint "country_id", null: false
    t.bigint "department_id", null: false
    t.bigint "job_title_id", null: false
    t.decimal "salary", precision: 14, scale: 2, null: false
    t.string "employment_type", default: "full_time", null: false
    t.string "status", default: "active", null: false
    t.date "hired_on", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["country_id", "full_name"], name: "index_employees_on_country_id_and_full_name"
    t.index ["country_id", "job_title_id", "salary"], name: "index_active_employees_for_insights", where: "((status)::text = 'active'::text)"
    t.index ["department_id"], name: "index_employees_on_department_id"
    t.index ["email"], name: "index_employees_on_email", unique: true
    t.index ["employee_code"], name: "index_employees_on_employee_code", unique: true
    t.index ["full_name", "email", "employee_code"], name: "index_employees_for_search", opclass: :gin_trgm_ops, using: :gin
    t.index ["full_name"], name: "index_employees_on_full_name"
    t.index ["job_title_id"], name: "index_employees_on_job_title_id"
    t.check_constraint "salary > 0::numeric", name: "employees_salary_positive"
    t.check_constraint "status::text = ANY (ARRAY['active'::character varying, 'inactive'::character varying]::text[])", name: "employees_status_known"
  end

  create_table "job_titles", force: :cascade do |t|
    t.string "name", null: false
    t.index ["name"], name: "index_job_titles_on_name", unique: true
  end

  create_table "salary_changes", force: :cascade do |t|
    t.bigint "employee_id", null: false
    t.bigint "changed_by_id"
    t.decimal "old_salary", precision: 14, scale: 2, null: false
    t.decimal "new_salary", precision: 14, scale: 2, null: false
    t.string "old_currency", limit: 3, null: false
    t.string "new_currency", limit: 3, null: false
    t.string "reason", null: false
    t.datetime "created_at", null: false
    t.index ["changed_by_id"], name: "index_salary_changes_on_changed_by_id"
    t.index ["employee_id", "created_at"], name: "index_salary_changes_on_employee_id_and_created_at"
  end

  create_table "sessions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "ip_address"
    t.string "user_agent"
    t.datetime "created_at", null: false
    t.index ["user_id"], name: "index_sessions_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "name", null: false
    t.string "email", null: false
    t.string "password_digest", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "audit_events", "users", on_delete: :nullify
  add_foreign_key "bank_accounts", "employees", on_delete: :cascade
  add_foreign_key "bank_accounts", "users", column: "added_by_id", on_delete: :nullify
  add_foreign_key "employees", "countries"
  add_foreign_key "employees", "departments"
  add_foreign_key "employees", "job_titles"
  add_foreign_key "salary_changes", "employees", on_delete: :cascade
  add_foreign_key "salary_changes", "users", column: "changed_by_id", on_delete: :nullify
  add_foreign_key "sessions", "users", on_delete: :cascade
end
