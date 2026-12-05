"""Serve the static game and the optional local memorial book."""
import json
import os
import re
import sqlite3
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / ".local"
LOCAL.mkdir(exist_ok=True)
DB = LOCAL / "memorial.sqlite"


def connect():
    db = sqlite3.connect(DB, timeout=5)
    db.row_factory = sqlite3.Row
    return db


with connect() as db:
    db.execute("CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, name TEXT, city TEXT, born INTEGER, ended INTEGER, note TEXT, candles INTEGER DEFAULT 0)")
    db.execute("CREATE TABLE IF NOT EXISTS candles (entry TEXT, visitor TEXT, PRIMARY KEY(entry, visitor))")


class Game(SimpleHTTPRequestHandler):
    def json(self, status, content):
        payload = json.dumps(content, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        route = urlsplit(self.path).path
        if route == "/api/memorial":
            with connect() as db:
                rows = db.execute("SELECT * FROM entries ORDER BY rowid DESC LIMIT 200").fetchall()
            return self.json(200, [dict(row) for row in rows])
        return super().do_GET()

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(ROOT) or any(part.startswith(".") for part in path.relative_to(ROOT).parts):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def do_POST(self):
        endpoint = urlsplit(self.path).path
        if endpoint not in ("/api/memorial", "/api/memorial/candle"):
            return self.json(404, {})
        if self.headers.get("Origin") and urlsplit(self.headers["Origin"]).netloc != self.headers.get("Host"):
            return self.json(403, {})
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 1 <= size <= 4096 or self.headers.get_content_type() != "application/json":
                return self.json(400, {})
            item = json.loads(self.rfile.read(size))
            ident = item["id"]
            if not isinstance(ident, str) or not re.fullmatch(r"[0-9A-Za-z-]{1,80}", ident):
                return self.json(400, {})
            with connect() as db:
                if endpoint.endswith("/candle"):
                    visitor = item["visitor"]
                    if not isinstance(visitor,str) or not re.fullmatch(r"[0-9A-Za-z-]{8,70}",visitor):
                        return self.json(400, {})
                    if not db.execute("SELECT 1 FROM entries WHERE id=?", (ident,)).fetchone():
                        return self.json(404, {})
                    added = db.execute("INSERT OR IGNORE INTO candles VALUES (?,?)",(ident,visitor)).rowcount
                    db.execute("UPDATE entries SET candles=candles+? WHERE id=?", (added,ident))
                else:
                    name,city,note = item["name"],item["city"],item.get("note","")
                    born,ended = item["born"],item["ended"]
                    if not all(isinstance(v,str) and len(v)<=max_len for v,max_len in [(name,80),(city,160),(note,240)]) or not all(type(v) is int for v in [born,ended]) or not 0 <= ended-born <= 115:
                        return self.json(400,{})
                    db.execute("INSERT OR IGNORE INTO entries (id,name,city,born,ended,note) VALUES (?,?,?,?,?,?)",(ident,name,city,born,ended,note))
            return self.json(200, {"ok":True})
        except (KeyError, TypeError, ValueError):
            return self.json(400, {})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", int(os.getenv("VETVI_PORT",4180))), partial(Game, directory=str(ROOT)))
    print("http://127.0.0.1:%s/" % server.server_port, flush=True)
    server.serve_forever()

