CREATE TABLE free_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL,
  body text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL,
  deleted_at timestamptz(3)
);

CREATE INDEX ix_free_posts_author_time ON free_posts (author_id, created_at DESC, id);

CREATE TABLE adoption_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL,
  species_label text,
  description text NOT NULL,
  region_label text NOT NULL,
  listing_type text NOT NULL CHECK (listing_type IN ('free', 'paid')),
  price_krw integer NOT NULL CHECK (
    (listing_type = 'free' AND price_krw = 0) OR (listing_type = 'paid' AND price_krw > 0)
  ),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'completed')),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL,
  deleted_at timestamptz(3)
);

CREATE INDEX ix_listings_author_time ON adoption_listings (author_id, created_at DESC, id);
