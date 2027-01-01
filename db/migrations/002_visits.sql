-- Daily totals of visits. Nothing about a visitor is stored: no address, no identifier, no exact time.
create table visit_counts (
  -- The day in Algiers.
  day date not null,
  event text not null check (event in ('visit', 'home', 'cv', 'video')),
  locale text not null check (locale in ('fr', 'en')),
  -- Two letters, or empty when unknown.
  country text not null check (country ~ '^([A-Z]{2})?$'),
  count integer not null check (count > 0),
  primary key (day, event, locale, country)
);
