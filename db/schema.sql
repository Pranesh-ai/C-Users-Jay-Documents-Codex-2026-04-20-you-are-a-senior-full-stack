create extension if not exists "pgcrypto";

create table if not exists destinations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text not null,
  region text,
  center_lat numeric(9,6),
  center_lng numeric(9,6),
  created_at timestamptz not null default now()
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  supplier_type text not null check (supplier_type in ('hotel', 'activity_operator', 'restaurant_group', 'dmc', 'guide')),
  contact_email text,
  contact_phone text,
  booking_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists experiences (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references destinations(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  name text not null,
  description text,
  category text not null check (category in ('hotel', 'activity', 'restaurant', 'transport', 'wellness', 'nightlife')),
  price_band text not null check (price_band in ('budget', 'mid', 'premium', 'luxury')),
  estimated_price numeric(10,2),
  currency text not null default 'USD',
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  address text,
  tags text[] not null default '{}',
  duration_minutes integer,
  min_party_size integer,
  max_party_size integer,
  curation_score integer not null default 50 check (curation_score between 0 and 100),
  inquiry_only boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_experiences_destination on experiences(destination_id);
create index if not exists idx_experiences_category on experiences(category);
create index if not exists idx_experiences_price_band on experiences(price_band);
create index if not exists idx_experiences_tags on experiences using gin(tags);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists trip_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  destination_id uuid not null references destinations(id) on delete cascade,
  trip_duration_days integer not null check (trip_duration_days > 0),
  budget_min numeric(10,2),
  budget_max numeric(10,2),
  currency text not null default 'USD',
  travel_style text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  trip_request_id uuid references trip_requests(id) on delete set null,
  title text not null,
  destination_id uuid not null references destinations(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'ready', 'booked', 'archived')),
  total_estimated_cost numeric(10,2),
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists itinerary_days (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references itineraries(id) on delete cascade,
  day_number integer not null,
  title text,
  summary text,
  unique (itinerary_id, day_number)
);

create table if not exists itinerary_items (
  id uuid primary key default gen_random_uuid(),
  itinerary_day_id uuid not null references itinerary_days(id) on delete cascade,
  experience_id uuid not null references experiences(id) on delete restrict,
  sort_order integer not null,
  start_time time,
  end_time time,
  notes text,
  locked_by_user boolean not null default false,
  unique (itinerary_day_id, sort_order)
);

create table if not exists booking_inquiries (
  id uuid primary key default gen_random_uuid(),
  itinerary_item_id uuid not null references itinerary_items(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'confirmed', 'declined')),
  traveler_message text,
  created_at timestamptz not null default now()
);
