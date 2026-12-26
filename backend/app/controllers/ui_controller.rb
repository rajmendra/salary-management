# Serves the built React app. In development, Vite serves it instead.
class UiController < ApplicationController
  allow_unauthenticated

  # Kept outside public/ on purpose. Files there are cached by browsers for a year, which is right
  # for assets with a new name in each version but would leave people on an old version of the app.
  class_attribute :page, default: Rails.root.join("ui/index.html")

  def show
    return render plain: "The UI has not been built. In development, run it with: npm run dev in frontend/", status: :not_found unless page.exist?

    # The page names the current asset files, so it must never be served from an old cache.
    response.headers["Cache-Control"] = "no-cache"
    render body: page.read, content_type: "text/html"
  end
end
