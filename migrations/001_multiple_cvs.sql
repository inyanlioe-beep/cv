-- Forward-only expansion: keep the legacy profile and attach all existing data to CV utama.
CREATE TABLE IF NOT EXISTS cvs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO cvs (label, name, headline, location, email, phone, summary, skills)
SELECT COALESCE(NULLIF(trim(name), ''), 'CV Utama'), name, headline, location, email, phone, summary, skills
FROM profiles WHERE id=1 AND NOT EXISTS (SELECT 1 FROM cvs);

ALTER TABLE documents ADD COLUMN cv_id INTEGER REFERENCES cvs(id) ON DELETE CASCADE;
ALTER TABLE sections ADD COLUMN cv_id INTEGER REFERENCES cvs(id) ON DELETE CASCADE;

UPDATE documents SET cv_id=(SELECT MIN(id) FROM cvs) WHERE cv_id IS NULL;
UPDATE sections SET cv_id=(SELECT MIN(id) FROM cvs) WHERE cv_id IS NULL;

DROP INDEX IF EXISTS sections_unique_content;

DELETE FROM documents AS duplicate
WHERE EXISTS (
  SELECT 1 FROM documents AS original
  WHERE original.id < duplicate.id
    AND original.cv_id = duplicate.cv_id
    AND original.extracted_text = duplicate.extracted_text
);

DELETE FROM sections WHERE id NOT IN (
  SELECT MIN(id) FROM sections
  GROUP BY cv_id, type, lower(trim(title)), lower(trim(organization)), lower(trim(period)), lower(trim(description))
);

CREATE UNIQUE INDEX sections_unique_content_per_cv
ON sections(cv_id, type, lower(trim(title)), lower(trim(organization)), lower(trim(period)), lower(trim(description)));
CREATE INDEX documents_by_cv ON documents(cv_id, id DESC);
CREATE INDEX sections_by_cv ON sections(cv_id, type, position, id);
