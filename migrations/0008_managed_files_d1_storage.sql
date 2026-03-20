CREATE TABLE IF NOT EXISTS managed_files (
  id TEXT PRIMARY KEY,
  storage_key TEXT NOT NULL UNIQUE,
  asset_kind TEXT NOT NULL,
  file_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  chunk_count INTEGER NOT NULL,
  sha256_hex TEXT,
  metadata_json TEXT,
  created_by_user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS managed_file_chunks (
  id TEXT PRIMARY KEY,
  file_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  byte_size INTEGER NOT NULL,
  body BLOB NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (file_id) REFERENCES managed_files(id),
  UNIQUE(file_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_managed_files_storage_key
  ON managed_files(storage_key);

CREATE INDEX IF NOT EXISTS idx_managed_files_asset_kind
  ON managed_files(asset_kind, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_managed_file_chunks_file
  ON managed_file_chunks(file_id, chunk_index);
