# The columns shared by export and upload, so an exported file can be edited and uploaded again.
module EmployeeSheet
  COLUMNS = {
    employee_code: "Employee code",
    full_name: "Full name",
    email: "Email",
    country: "Country",
    currency: "Currency",
    salary: "Annual salary",
    department: "Department",
    job_title: "Job title",
    employment_type: "Employment type",
    status: "Status",
    hired_on: "Hired on",
    reason: "Reason for salary change"
  }.freeze

  MAX_ROWS = 10_000
end
