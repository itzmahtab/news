-- Unsplash API integration: query → photo cache (pinned once resolved, so a
-- post's images don't change over time and the API rate limit is respected).
CREATE TABLE unsplash_cache (
  query      TEXT    PRIMARY KEY,
  data       TEXT,             -- JSON photo record, NULL when nothing matched / failed
  fetched_at INTEGER NOT NULL
);

INSERT INTO categories (slug, name_en, name_bn, desc_en, desc_bn, color, sort_order, created_at) VALUES
  ('research', 'Research', 'গবেষণা', 'How research works: from the first paper you read to the one you publish.', 'গবেষণা কীভাবে হয়: প্রথম পড়া পেপার থেকে নিজের প্রকাশিত পেপার পর্যন্ত।', 'blue', 5, 1764302400000);

INSERT INTO tags (slug, name) VALUES ('research', 'research'), ('academic-writing', 'academic-writing'), ('deep-learning', 'deep-learning'), ('phd', 'phd');
