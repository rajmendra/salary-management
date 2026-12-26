# A login. Kept in the database so that logging out ends access at once.
class Session < ApplicationRecord
  LIFETIME = 12.hours

  belongs_to :user

  scope :active, -> { where(created_at: LIFETIME.ago..) }
end
