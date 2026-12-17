CREATE TABLE free_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES free_posts(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  body text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  deleted_at timestamptz(3)
);
CREATE INDEX ix_free_post_comments_post_time ON free_post_comments(post_id, created_at, id);

CREATE TABLE adoption_photos (
  listing_id uuid NOT NULL REFERENCES adoption_listings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  media_asset_id uuid NOT NULL UNIQUE REFERENCES media_assets(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  sort_order integer NOT NULL CHECK (sort_order BETWEEN 0 AND 4),
  PRIMARY KEY (listing_id, media_asset_id),
  UNIQUE (listing_id, sort_order)
);
CREATE INDEX ix_free_posts_feed ON free_posts(created_at DESC, id DESC) WHERE deleted_at IS NULL;
CREATE INDEX ix_adoption_feed ON adoption_listings(created_at DESC, id DESC) WHERE deleted_at IS NULL;
