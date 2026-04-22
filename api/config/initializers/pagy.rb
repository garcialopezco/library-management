# frozen_string_literal: true

require "pagy"

Pagy::OPTIONS[:limit]            = 20
Pagy::OPTIONS[:client_max_limit] = 100
Pagy::OPTIONS.freeze
