class CreateAuditEvents < ActiveRecord::Migration[8.1]
  def change
    create_table :audit_events do |t|
      t.references :user, foreign_key: { on_delete: :nullify }, index: false
      # Names are copied, so an entry still makes sense after a user or an employee is deleted.
      t.string :user_name, null: false
      t.string :action, null: false
      t.bigint :employee_id
      t.string :employee_name
      t.jsonb :details, null: false, default: {}
      t.string :ip_address
      t.datetime :created_at, null: false

      t.index %i[ user_id id ]
      t.index %i[ action id ]
      t.index %i[ employee_id id ]
    end
  end
end
