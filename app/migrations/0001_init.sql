CREATE TABLE requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  system_type TEXT NOT NULL DEFAULT 'other' CHECK (system_type IN ('rag','agent','chatbot','classifier','extraction','other')),
  stage       TEXT NOT NULL DEFAULT 'prototype' CHECK (stage IN ('idea','prototype','production')),
  is_public   INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0,1)),
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','triaged','planned','answered','declined')),
  status_note TEXT NOT NULL DEFAULT '',
  votes       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE leads (
  request_id   INTEGER PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL DEFAULT '' CHECK (length(contact_name) <= 120),
  email        TEXT NOT NULL CHECK (length(email) <= 254),
  company      TEXT NOT NULL DEFAULT '' CHECK (length(company) <= 120),
  role         TEXT NOT NULL DEFAULT '' CHECK (length(role) <= 120),
  consent_at   TEXT NOT NULL
);
CREATE TABLE votes (request_id INTEGER NOT NULL, voter TEXT NOT NULL, PRIMARY KEY (request_id, voter));
CREATE INDEX idx_requests_status ON requests(status);
