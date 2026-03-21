PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS entity_code_counters (
  entity_key TEXT NOT NULL,
  year_token TEXT NOT NULL,
  last_serial INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (entity_key, year_token)
);

ALTER TABLE users ADD COLUMN user_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_user_code_unique
  ON users(user_code)
  WHERE user_code IS NOT NULL;

WITH ordered_users AS (
  SELECT
    id,
    substr(strftime('%Y', COALESCE(created_at, CURRENT_TIMESTAMP)), 3, 2) AS year_token,
    ROW_NUMBER() OVER (
      PARTITION BY substr(strftime('%Y', COALESCE(created_at, CURRENT_TIMESTAMP)), 3, 2)
      ORDER BY COALESCE(created_at, CURRENT_TIMESTAMP), id
    ) AS serial
  FROM users
)
UPDATE users
SET user_code = (
  SELECT 'US-' || year_token || '-' || printf('%05d', serial)
  FROM ordered_users
  WHERE ordered_users.id = users.id
)
WHERE user_code IS NULL
  OR user_code NOT GLOB 'US-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]';

WITH ordered_books AS (
  SELECT
    id,
    substr(strftime('%Y', COALESCE(created_at, CURRENT_TIMESTAMP)), 3, 2) AS year_token,
    ROW_NUMBER() OVER (
      PARTITION BY substr(strftime('%Y', COALESCE(created_at, CURRENT_TIMESTAMP)), 3, 2)
      ORDER BY COALESCE(created_at, CURRENT_TIMESTAMP), id
    ) AS serial
  FROM bibliographic_records
)
UPDATE bibliographic_records
SET record_code = (
  SELECT 'BK-' || year_token || '-' || printf('%05d', serial)
  FROM ordered_books
  WHERE ordered_books.id = bibliographic_records.id
)
WHERE record_code IS NULL
  OR record_code NOT GLOB 'BK-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]';

WITH ordered_members AS (
  SELECT
    id,
    substr(strftime('%Y', COALESCE(joined_at, created_at, CURRENT_TIMESTAMP)), 3, 2) AS year_token,
    ROW_NUMBER() OVER (
      PARTITION BY substr(strftime('%Y', COALESCE(joined_at, created_at, CURRENT_TIMESTAMP)), 3, 2)
      ORDER BY COALESCE(joined_at, created_at, CURRENT_TIMESTAMP), id
    ) AS serial
  FROM members
)
UPDATE members
SET member_no = (
  SELECT 'MB-' || year_token || '-' || printf('%05d', serial)
  FROM ordered_members
  WHERE ordered_members.id = members.id
)
WHERE member_no IS NULL
  OR member_no NOT GLOB 'MB-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]';

WITH ordered_receipts AS (
  SELECT
    id,
    substr(strftime('%Y', COALESCE(issued_at, created_at, CURRENT_TIMESTAMP)), 3, 2) AS year_token,
    ROW_NUMBER() OVER (
      PARTITION BY substr(strftime('%Y', COALESCE(issued_at, created_at, CURRENT_TIMESTAMP)), 3, 2)
      ORDER BY COALESCE(issued_at, created_at, CURRENT_TIMESTAMP), id
    ) AS serial
  FROM receipts
)
UPDATE receipts
SET receipt_no = (
  SELECT 'RE-' || year_token || '-' || printf('%05d', serial)
  FROM ordered_receipts
  WHERE ordered_receipts.id = receipts.id
)
WHERE receipt_no IS NULL
  OR receipt_no NOT GLOB 'RE-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]';

INSERT INTO entity_code_counters (entity_key, year_token, last_serial, updated_at)
SELECT
  'user',
  substr(user_code, 4, 2),
  MAX(CAST(substr(user_code, 7) AS INTEGER)),
  CURRENT_TIMESTAMP
FROM users
WHERE user_code GLOB 'US-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]'
GROUP BY substr(user_code, 4, 2)
ON CONFLICT(entity_key, year_token) DO UPDATE
SET
  last_serial = excluded.last_serial,
  updated_at = excluded.updated_at;

INSERT INTO entity_code_counters (entity_key, year_token, last_serial, updated_at)
SELECT
  'book',
  substr(record_code, 4, 2),
  MAX(CAST(substr(record_code, 7) AS INTEGER)),
  CURRENT_TIMESTAMP
FROM bibliographic_records
WHERE record_code GLOB 'BK-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]'
GROUP BY substr(record_code, 4, 2)
ON CONFLICT(entity_key, year_token) DO UPDATE
SET
  last_serial = excluded.last_serial,
  updated_at = excluded.updated_at;

INSERT INTO entity_code_counters (entity_key, year_token, last_serial, updated_at)
SELECT
  'member',
  substr(member_no, 4, 2),
  MAX(CAST(substr(member_no, 7) AS INTEGER)),
  CURRENT_TIMESTAMP
FROM members
WHERE member_no GLOB 'MB-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]'
GROUP BY substr(member_no, 4, 2)
ON CONFLICT(entity_key, year_token) DO UPDATE
SET
  last_serial = excluded.last_serial,
  updated_at = excluded.updated_at;

INSERT INTO entity_code_counters (entity_key, year_token, last_serial, updated_at)
SELECT
  'receipt',
  substr(receipt_no, 4, 2),
  MAX(CAST(substr(receipt_no, 7) AS INTEGER)),
  CURRENT_TIMESTAMP
FROM receipts
WHERE receipt_no GLOB 'RE-[0-9][0-9]-[0-9][0-9][0-9][0-9][0-9]'
GROUP BY substr(receipt_no, 4, 2)
ON CONFLICT(entity_key, year_token) DO UPDATE
SET
  last_serial = excluded.last_serial,
  updated_at = excluded.updated_at;

UPDATE qr_links
SET target_path = COALESCE(
  (
    SELECT '/b/' || bibliographic_records.record_code
    FROM book_copies
    INNER JOIN bibliographic_records
      ON bibliographic_records.id = book_copies.bibliographic_record_id
    WHERE book_copies.id = qr_links.entity_id
      AND bibliographic_records.record_code IS NOT NULL
    LIMIT 1
  ),
  target_path
)
WHERE entity_type = 'book_copy';
