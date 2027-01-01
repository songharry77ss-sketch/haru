-- 하루 데이터베이스(Cloudflare D1 = SQLite). 개발·시험용 내장 SQLite 도 이 파일을 그대로 쓴다.
-- 시각은 모두 1970년부터 센 밀리초(정수)다.
CREATE TABLE users (
  id              TEXT PRIMARY KEY,
  token_hash      TEXT UNIQUE NOT NULL,
  recovery_code   TEXT UNIQUE NOT NULL,
  guardian_code   TEXT UNIQUE NOT NULL,
  nickname        TEXT NOT NULL,
  age_group       TEXT NOT NULL DEFAULT 'teen',
  character       TEXT NOT NULL,
  pet_name        TEXT NOT NULL,
  coins           INTEGER NOT NULL DEFAULT 100,
  gems            INTEGER NOT NULL DEFAULT 3,
  daily_limit_min INTEGER NOT NULL DEFAULT 30,
  created_at      INTEGER NOT NULL
);

CREATE TABLE pets (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  intimacy   REAL NOT NULL DEFAULT 8,
  fullness   REAL NOT NULL DEFAULT 70,
  energy     REAL NOT NULL DEFAULT 90,
  mood       TEXT NOT NULL DEFAULT 'calm',
  mood_until INTEGER NOT NULL DEFAULT 0,
  equipped   TEXT NOT NULL DEFAULT '{}',
  theme      TEXT NOT NULL DEFAULT 'sunny',
  last_tick  INTEGER NOT NULL
);

CREATE TABLE inventory (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id     TEXT NOT NULL,
  acquired_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  data       TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_events_user_time ON events(user_id, created_at);
CREATE INDEX idx_events_user_type_time ON events(user_id, type, created_at);

CREATE TABLE messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL,
  content    TEXT NOT NULL,
  emotion    TEXT,
  risk       TEXT NOT NULL DEFAULT 'none',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_messages_user_id ON messages(user_id, id);

CREATE TABLE diary (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        TEXT NOT NULL,
  content    TEXT NOT NULL,
  mood       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_diary_user_day ON diary(user_id, day);

CREATE TABLE usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     TEXT NOT NULL,
  seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE rewards (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     TEXT NOT NULL,
  kind    TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, kind)
);
