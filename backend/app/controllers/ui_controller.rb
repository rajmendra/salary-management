# Serves the built React app. In development, Vite serves it instead.
class UiController < ApplicationController
  allow_unauthenticated

  INDEX = Rails.public_path.join("index.html")

  def show
    return render plain: "Build the UI first: npm run build in frontend/", status: :not_found unless INDEX.exist?

    # The page names the current asset files, so it must never be served from an old cache.
    response.headers["Cache-Control"] = "no-cache"
    render body: INDEX.read, content_type: "text/html"
  end
end
