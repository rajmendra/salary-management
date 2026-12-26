# Filters, sorts and pages the employee list.
class EmployeeSearch
  include ActiveModel::Model
  include ActiveModel::Attributes

  MAX_PER_PAGE = 100
  SORT_COLUMNS = {
    "full_name" => "employees.full_name",
    "employee_code" => "employees.employee_code",
    "hired_on" => "employees.hired_on",
    "salary" => "employees.salary",
    "country" => "countries.name",
    "department" => "departments.name",
    "job_title" => "job_titles.name"
  }.freeze

  attribute :q, :string
  attribute :country_id, :integer
  attribute :department_id, :integer
  attribute :job_title_id, :integer
  attribute :status, :string
  attribute :sort, :string, default: "full_name"
  attribute :direction, :string, default: "asc"
  attribute :page, :integer, default: 1
  attribute :per_page, :integer, default: 25

  validates :sort, inclusion: { in: SORT_COLUMNS.keys }
  validates :direction, inclusion: { in: %w[ asc desc ] }
  validates :page, numericality: { greater_than: 0, less_than: 1_000_000 }
  validates :per_page, numericality: { in: 1..MAX_PER_PAGE }
  validate :salary_sort_needs_one_currency

  def results
    filtered.includes(:country, :department, :job_title)
      .left_joins(sort_join).order(Arel.sql("#{SORT_COLUMNS.fetch(sort)} #{direction}"), :id)
      .limit(per_page).offset((page - 1) * per_page)
  end

  def total = filtered.count

  # Every matching employee, without paging. Bulk actions work on this.
  def filtered
    scope = Employee.where({ country_id:, department_id:, job_title_id:, status: }.compact_blank)
    return scope if q.blank?

    pattern = "%#{Employee.sanitize_sql_like(q.strip)}%"
    scope.where("full_name ILIKE :p OR email ILIKE :p OR employee_code ILIKE :p", p: pattern)
  end

  # The filters in words, for the audit log.
  def filter_names
    {
      search: q, country: Country.find_by(id: country_id)&.name, department: Department.find_by(id: department_id)&.name,
      job_title: JobTitle.find_by(id: job_title_id)&.name, status:
    }.compact_blank
  end

  private

  def sort_join
    sort.to_sym if %w[ country department job_title ].include?(sort)
  end

  # 5,000,000 JPY is not more than 90,000 USD, so ranking raw amounts would mislead.
  def salary_sort_needs_one_currency
    errors.add(:sort, "by salary needs a country, because currencies differ") if sort == "salary" && country_id.blank?
  end
end
