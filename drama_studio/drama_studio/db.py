import json
import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS videos(
  id TEXT PRIMARY KEY, title TEXT, channel TEXT, published TEXT,
  duration_sec INTEGER, views INTEGER, likes INTEGER, comments INTEGER, description TEXT);
CREATE TABLE IF NOT EXISTS comments(
  video_id TEXT, text TEXT, likes INTEGER);
CREATE TABLE IF NOT EXISTS patterns(
  video_id TEXT PRIMARY KEY, format TEXT, data TEXT);
"""


def connect(path="drama.db"):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(path)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    return con


def upsert_video(con, v: dict):
    con.execute(
        "INSERT OR REPLACE INTO videos VALUES(:id,:title,:channel,:published,"
        ":duration_sec,:views,:likes,:comments,:description)", v)
    con.commit()


def add_comments(con, video_id, items):
    con.execute("DELETE FROM comments WHERE video_id=?", (video_id,))
    con.executemany("INSERT INTO comments VALUES(?,?,?)",
                    [(video_id, t, l) for t, l in items])
    con.commit()


def save_pattern(con, video_id, fmt, data: dict):
    con.execute("INSERT OR REPLACE INTO patterns VALUES(?,?,?)",
                (video_id, fmt, json.dumps(data, ensure_ascii=False)))
    con.commit()


def load_patterns(con, fmt=None):
    q, a = "SELECT * FROM patterns", ()
    if fmt:
        q, a = q + " WHERE format=?", (fmt,)
    return [dict(json.loads(r["data"]), video_id=r["video_id"], format=r["format"])
            for r in con.execute(q, a)]
