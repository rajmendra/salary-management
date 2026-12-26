# Fills the database with generated data. Engineers run this often, so it is built for speed:
# rows are made as plain hashes and written with a few large INSERTs, skipping one model object
# and one query per row. The same seed always gives the same people and salaries.
class Seeder
  BATCH_SIZE = 2_500
  NAMES = Rails.root.join("db/seed_data")

  # Country => [ code, currency, headcount weight, typical pay for a mid-level job ]
  COUNTRIES = {
    "India" => [ "IN", "INR", 30, 1_800_000 ],
    "United States" => [ "US", "USD", 20, 110_000 ],
    "United Kingdom" => [ "GB", "GBP", 10, 58_000 ],
    "Germany" => [ "DE", "EUR", 9, 65_000 ],
    "United Arab Emirates" => [ "AE", "AED", 8, 220_000 ],
    "Brazil" => [ "BR", "BRL", 7, 130_000 ],
    "Canada" => [ "CA", "CAD", 5, 95_000 ],
    "Singapore" => [ "SG", "SGD", 4, 90_000 ],
    "Australia" => [ "AU", "AUD", 4, 105_000 ],
    "Japan" => [ "JP", "JPY", 3, 7_500_000 ]
  }.freeze

  # Department => { job title => pay compared with a mid-level job }
  JOBS = {
    "Engineering" => { "Software Engineer" => 1.0, "Senior Software Engineer" => 1.45, "Engineering Manager" => 1.9, "QA Engineer" => 0.8 },
    "Product" => { "Product Manager" => 1.35, "Product Designer" => 1.0 },
    "Data" => { "Data Analyst" => 0.85, "Data Scientist" => 1.25 },
    "Sales" => { "Sales Representative" => 0.7, "Sales Manager" => 1.3 },
    "Marketing" => { "Marketing Specialist" => 0.7, "Marketing Manager" => 1.2 },
    "Finance" => { "Accountant" => 0.75, "Finance Manager" => 1.4 },
    "Human Resources" => { "HR Specialist" => 0.7, "HR Manager" => 1.2 },
    "Operations" => { "Operations Analyst" => 0.75, "Operations Manager" => 1.25 },
    "Customer Support" => { "Support Agent" => 0.5, "Support Lead" => 0.8 }
  }.freeze

  DEMO_USER = { name: "Demo HR Manager", email: "hr@example.com" }.freeze

  def initialize(count: 10_000, seed: 42, today: Date.current)
    @count = count
    @random = Random.new(seed)
    @today = today
  end

  # Replaces all employees. One transaction, so a failure leaves the old data in place.
  def run
    ActiveRecord::Base.transaction do
      # CASCADE also clears the tables that belong to employees, such as their salary history.
      # The audit log goes too, because its entries would point at different people.
      Employee.connection.execute("TRUNCATE employees, audit_events RESTART IDENTITY CASCADE")
      load_reference_data
      (1..@count).each_slice(BATCH_SIZE) do |ids|
        employees = ids.map { |id| employee_row(id) }
        Employee.insert_all!(employees, returning: false)
        SalaryChange.insert_all!(employees.filter_map { |employee| past_raise(employee) }, returning: false)
      end
      Employee.connection.execute("SELECT setval('employees_id_seq', #{@count.to_i})")
    end
    # Bulk loads leave the query planner with old statistics.
    Employee.connection.execute("ANALYZE employees, salary_changes")
  end

  def self.create_demo_user(password)
    User.find_or_initialize_by(email: DEMO_USER[:email]).update!(name: DEMO_USER[:name], password:)
  end

  private

  def load_reference_data
    Country.upsert_all(COUNTRIES.map { |name, (code, currency)| { name:, code:, currency_code: currency } }, unique_by: :code)
    Department.upsert_all(JOBS.keys.map { |name| { name: } }, unique_by: :name)
    JobTitle.upsert_all(JOBS.values.flat_map(&:keys).map { |name| { name: } }, unique_by: :name)

    @first_names, @last_names = %w[ first_names last_names ].map { |file| NAMES.join("#{file}.txt").readlines(chomp: true).compact_blank }
    country_ids, department_ids, job_title_ids = [ Country, Department, JobTitle ].map { |model| model.pluck(:name, :id).to_h }

    @currencies = Country.pluck(:id, :currency_code).to_h

    # Weighted choices become plain arrays, so picking one is a single random index.
    @places = COUNTRIES.flat_map { |name, (_, _, weight, pay)| [ [ country_ids.fetch(name), pay ] ] * weight }
    @jobs = JOBS.flat_map { |department, titles| titles.map { |title, level| [ department_ids.fetch(department), job_title_ids.fetch(title), level ] } }
  end

  def employee_row(id)
    first, last = pick(@first_names), pick(@last_names)
    country_id, typical_pay = pick(@places)
    department_id, job_title_id, level = pick(@jobs)

    {
      id:, employee_code: Employee.code_for(id), full_name: "#{first} #{last}",
      email: "#{first}.#{last}.#{id}@example.com".downcase,
      country_id:, department_id:, job_title_id:, salary: salary_for(typical_pay * level),
      employment_type: pick(%w[ full_time ] * 18 + %w[ part_time contract ]),
      status: @random.rand < 0.04 ? "inactive" : "active",
      hired_on: @today - @random.rand(30..3_650)
    }
  end

  # Most people who joined over a year ago have had one raise since.
  def past_raise(employee)
    days_employed = (@today - employee[:hired_on]).to_i
    return if days_employed < 400 || @random.rand < 0.25

    currency = @currencies.fetch(employee[:country_id])
    {
      employee_id: employee[:id], reason: "Yearly review", old_currency: currency, new_currency: currency,
      old_salary: (employee[:salary] / @random.rand(1.03..1.12)).round, new_salary: employee[:salary],
      created_at: (@today - @random.rand(10..[ days_employed - 350, 900 ].min)).noon
    }
  end

  # Most pay sits close to the typical figure. About 2% is far off, to give HR something to find.
  def salary_for(typical)
    spread = Math.exp(normal * 0.09)
    spread *= pick([ 0.6, 1.6 ]) if @random.rand < 0.02
    step = typical > 1_000_000 ? 10_000 : 500
    (typical * spread / step).round * step
  end

  def normal = Math.sqrt(-2 * Math.log(1 - @random.rand)) * Math.cos(2 * Math::PI * @random.rand)
  def pick(list) = list[@random.rand(list.size)]
end
