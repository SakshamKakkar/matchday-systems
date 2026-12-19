"""Small local teaching examples. Only synthetic match and ticket data."""
import sqlite3
import time
from contextlib import contextmanager
from dataclasses import dataclass, field


@dataclass
class MatchFlow:
    """One ordered stream of goals. A real system would persist its offset."""
    offset: int = 0
    pending: dict = field(default_factory=dict)
    scores: list = field(default_factory=lambda: [0, 0])

    def receive(self, sequence, team):
        if type(sequence) is not int or sequence < 1 or team not in (0, 1):
            raise ValueError("Expected a positive sequence and a team index of 0 or 1")
        if sequence <= self.offset:
            return []
        if sequence > self.offset + 1000:
            raise ValueError("Gap too large. Fetch a new snapshot.")
        if self.pending.setdefault(sequence, team) != team:
            raise ValueError("Conflicting event in the buffer")
        applied = []
        while self.offset + 1 in self.pending:
            self.offset += 1
            self.scores[self.pending.pop(self.offset)] += 1
            applied.append(self.offset)
        return applied


@contextmanager
def writer(path):
    """Acquire SQLite's writer lock before checking the clock or balances."""
    db = sqlite3.connect(path, timeout=10, isolation_level=None)
    try:
        db.execute("BEGIN IMMEDIATE")
        yield db
        db.commit()
    except BaseException:
        db.rollback()
        raise
    finally:
        db.close()


def setup(path):
    with writer(path) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS seats(
          seat TEXT PRIMARY KEY, owner TEXT, expires INTEGER,
          sold INTEGER NOT NULL DEFAULT 0 CHECK(sold IN (0,1)))""")
        db.execute("INSERT OR IGNORE INTO seats(seat) VALUES ('A07')")
        db.execute("""CREATE TABLE IF NOT EXISTS payments(
          request_id TEXT PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount > 0))""")
        db.execute("""CREATE TABLE IF NOT EXISTS entries(
          request_id TEXT, account TEXT CHECK(account IN ('fan','club')),
          delta INTEGER NOT NULL, PRIMARY KEY(request_id, account))""")


def hold(path, fan, seat="A07", clock=time.time):
    if not fan:
        raise ValueError("Missing fan")
    with writer(path) as db:
        now = int(clock() * 1000)
        result = db.execute("""UPDATE seats SET owner=?, expires=?
          WHERE seat=? AND sold=0 AND (owner IS NULL OR expires<=?)""",
                            (fan, now + 15000, seat, now))
        return result.rowcount == 1


def confirm(path, fan, seat="A07", clock=time.time):
    with writer(path) as db:
        result = db.execute("""UPDATE seats SET sold=1, expires=NULL
          WHERE seat=? AND owner=? AND sold=0 AND expires>?""",
                            (seat, fan, int(clock() * 1000)))
        return result.rowcount == 1


def balances(db):
    """The opening balance is 200,000 paise for the fan and zero for the club."""
    totals = dict(db.execute("SELECT account, SUM(delta) FROM entries GROUP BY account"))
    return 200000 + totals.get("fan", 0), totals.get("club", 0)


def payment(path, request_id, paise):
    """The same request ID with the same amount returns the existing receipt."""
    if type(paise) is not int or paise <= 0 or not request_id:
        raise ValueError("Expected an ID and positive integer paise")
    with writer(path) as db:
        existing = db.execute("SELECT amount FROM payments WHERE request_id=?",
                              (request_id,)).fetchone()
        if existing:
            if existing[0] != paise:
                raise ValueError("Conflicting request")
            return request_id
        if balances(db)[0] < paise:
            raise ValueError("Insufficient balance")
        db.execute("INSERT INTO payments VALUES (?,?)", (request_id, paise))
        db.executemany("INSERT INTO entries VALUES (?,?,?)",
                       [(request_id, "fan", -paise), (request_id, "club", paise)])
        return request_id

