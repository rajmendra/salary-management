# bin/rails db:seed replaces all employees with generated ones.
#   COUNT=1000000   how many employees to create (default 10,000)
#   DEMO_PASSWORD   password for the demo login (required in production)
require "seeder"

if Rails.env.production? && Employee.exists? && ENV["RESET_DATA"] != "yes"
  puts "Employees already exist, so nothing was changed. Set RESET_DATA=yes to replace them."
else
  count = Integer(ENV.fetch("COUNT", 10_000))
  password = Rails.env.production? ? ENV.fetch("DEMO_PASSWORD") : ENV.fetch("DEMO_PASSWORD", "demo-password-123")

  started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
  Seeder.new(count:).run
  seconds = Process.clock_gettime(Process::CLOCK_MONOTONIC) - started
  Seeder.create_demo_user(password)
  puts "Created #{count} employees in #{seconds.round(2)}s. Log in as #{Seeder::DEMO_USER[:email]}."
end
