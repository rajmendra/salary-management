# 1. Build the React app.
FROM node:22-slim AS ui
WORKDIR /ui
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Install the gems. Compilers stay in this stage.
FROM ruby:3.3-slim AS gems
RUN apt-get update -qq && apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev pkg-config
WORKDIR /app
ENV BUNDLE_DEPLOYMENT=1 BUNDLE_WITHOUT=development:test
COPY backend/.ruby-version backend/Gemfile backend/Gemfile.lock ./
RUN bundle install && rm -rf vendor/bundle/ruby/*/cache

# 3. The image that runs.
FROM ruby:3.3-slim
RUN apt-get update -qq && apt-get install -y --no-install-recommends libpq5 tzdata && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV RAILS_ENV=production BUNDLE_DEPLOYMENT=1 BUNDLE_WITHOUT=development:test RUBY_YJIT_ENABLE=1
COPY backend/ ./
COPY --from=gems /app/vendor/bundle ./vendor/bundle
COPY --from=ui /ui/dist/ ./public/
# The page itself must not be cached. See UiController.
RUN mkdir ui && mv public/index.html ui/
RUN useradd --system --create-home app && mkdir -p tmp/pids log && chown -R app tmp log
USER app
EXPOSE 3000
CMD ["bin/start"]
