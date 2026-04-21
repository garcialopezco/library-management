module SoftDeletable
  extend ActiveSupport::Concern

  included do
    scope :kept,      -> { where(discarded_at: nil) }
    scope :discarded, -> { where.not(discarded_at: nil) }
  end

  def discard!
    update!(discarded_at: Time.current)
  end
end
