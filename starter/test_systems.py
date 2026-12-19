"""Run with python3 -m unittest -v in this directory."""
import tempfile
import unittest
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from systems import MatchFlow, setup, hold, confirm, payment, writer, balances


def race(count, task):
    """Release N Python threads together. Each operation opens its own connection."""
    start = Barrier(count, timeout=10)

    def worker(number):
        start.wait()
        return task(number)

    with ThreadPoolExecutor(max_workers=count) as pool:
        return list(pool.map(worker, range(count)))


class SystemTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = Path(folder.name) / "lab.sqlite"
        setup(self.db)

    def test_one_winner_and_no_resale(self):
        winners = race(20, lambda i: hold(self.db, str(i), clock=lambda: 10))
        self.assertEqual(sum(winners), 1)
        owner = str(winners.index(True))
        self.assertFalse(confirm(self.db, "intruder", clock=lambda: 11))
        self.assertTrue(confirm(self.db, owner, clock=lambda: 11))
        self.assertFalse(hold(self.db, "another fan", clock=lambda: 999))

    def test_exact_expiry_boundary(self):
        self.assertTrue(hold(self.db, "A", clock=lambda: 10))
        self.assertFalse(hold(self.db, "B", clock=lambda: 24))
        self.assertFalse(confirm(self.db, "A", clock=lambda: 25))
        self.assertTrue(hold(self.db, "B", clock=lambda: 25))
        self.assertFalse(confirm(self.db, "A", clock=lambda: 26))
        self.assertTrue(confirm(self.db, "B", clock=lambda: 26))

    def test_reordered_goals(self):
        feed = MatchFlow()
        for number in [1, 1, 3, 3, 2, 1]:
            feed.receive(number, (number - 1) % 2)
        self.assertEqual(feed.scores, [2, 1])
        self.assertEqual(feed.pending, {})

    def test_conflicting_future_event_and_gap_limit(self):
        feed = MatchFlow()
        feed.receive(2, 1)
        with self.assertRaises(ValueError):
            feed.receive(2, 0)
        with self.assertRaises(ValueError):
            feed.receive(1001, 0)

    def test_concurrent_payment_retries(self):
        receipts = race(12, lambda _: payment(self.db, "P1", 50000))
        self.assertEqual(receipts, ["P1"] * 12)
        with writer(self.db) as db:
            self.assertEqual(balances(db), (150000, 50000))
            self.assertEqual(db.execute("SELECT COUNT(*) FROM entries").fetchone()[0], 2)

    def test_changed_amount_and_overdraft(self):
        payment(self.db, "P1", 50000)
        with self.assertRaises(ValueError):
            payment(self.db, "P1", 1)
        with self.assertRaises(ValueError):
            payment(self.db, "P2", 150001)

    def test_rollback_between_entries(self):
        with writer(self.db) as db:
            db.execute("""CREATE TRIGGER fail_credit BEFORE INSERT ON entries
              WHEN NEW.account='club' BEGIN SELECT RAISE(ABORT,'simulated crash'); END""")
        with self.assertRaisesRegex(Exception, "simulated crash"):
            payment(self.db, "P1", 50000)
        with writer(self.db) as db:
            self.assertEqual(balances(db), (200000, 0))
            self.assertEqual(db.execute("SELECT COUNT(*) FROM payments").fetchone()[0], 0)
            db.execute("DROP TRIGGER fail_credit")
        self.assertEqual(payment(self.db, "P1", 50000), "P1")


if __name__ == "__main__":
    unittest.main(verbosity=2)
