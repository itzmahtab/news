-- Full-text search: FTS5 with the trigram tokenizer. Trigrams match substrings
-- in any script, so Bangla (with its vowel signs and conjuncts) is searchable
-- exactly like English, and LIKE-style partial words work too.
CREATE VIRTUAL TABLE post_search USING fts5(
  title,
  excerpt,
  body,
  post_id UNINDEXED,
  locale UNINDEXED,
  tokenize = 'trigram'
);

INSERT INTO post_search (rowid, title, excerpt, body, post_id, locale)
  SELECT id, title, excerpt, body, post_id, locale FROM post_translations;

-- Keep the index in sync with post_translations, whatever writes to it.
CREATE TRIGGER post_search_ai AFTER INSERT ON post_translations BEGIN
  INSERT INTO post_search (rowid, title, excerpt, body, post_id, locale)
  VALUES (new.id, new.title, new.excerpt, new.body, new.post_id, new.locale);
END;
CREATE TRIGGER post_search_ad AFTER DELETE ON post_translations BEGIN
  DELETE FROM post_search WHERE rowid = old.id;
END;
CREATE TRIGGER post_search_au AFTER UPDATE ON post_translations BEGIN
  DELETE FROM post_search WHERE rowid = old.id;
  INSERT INTO post_search (rowid, title, excerpt, body, post_id, locale)
  VALUES (new.id, new.title, new.excerpt, new.body, new.post_id, new.locale);
END;
