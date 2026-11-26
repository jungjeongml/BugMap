CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  object_key text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  byte_size bigint NOT NULL CHECK (byte_size BETWEEN 1 AND 10485760),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'uploaded', 'attached')),
  expires_at timestamptz(3) NOT NULL,
  cleaned_at timestamptz(3),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX ix_media_cleanup ON media_assets (expires_at) WHERE cleaned_at IS NULL;

CREATE TABLE sightings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  species_label text,
  kind text NOT NULL CHECK (kind IN ('observed', 'collected')),
  occurred_at timestamptz(3) NOT NULL,
  description text NOT NULL DEFAULT '',
  location_visibility text CHECK (location_visibility IN ('exact', 'approximate')),
  exact_location public.geometry(Point,4326),
  public_location public.geometry(Point,4326),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  deleted_at timestamptz(3),
  CHECK (public_location IS NULL OR exact_location IS NOT NULL),
  CHECK ((public_location IS NULL) = (location_visibility IS NULL))
);

CREATE INDEX ix_sightings_public_location ON sightings USING gist (public_location)
  WHERE deleted_at IS NULL AND public_location IS NOT NULL;
CREATE INDEX ix_sightings_occurred ON sightings (occurred_at DESC, id DESC)
  WHERE deleted_at IS NULL AND public_location IS NOT NULL;
CREATE INDEX ix_sightings_author_time ON sightings (author_id, occurred_at DESC, id DESC);

CREATE TABLE sighting_photos (
  sighting_id uuid NOT NULL REFERENCES sightings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  media_asset_id uuid NOT NULL UNIQUE REFERENCES media_assets(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  sort_order integer NOT NULL CHECK (sort_order BETWEEN 0 AND 2),
  PRIMARY KEY (sighting_id, media_asset_id),
  UNIQUE (sighting_id, sort_order)
);

CREATE TABLE idempotency_requests (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  operation text NOT NULL,
  request_key text NOT NULL,
  request_hash text NOT NULL,
  response_status integer,
  response_body jsonb,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, operation, request_key)
);
