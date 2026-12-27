"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import math
import unittest

from kit_checks import ROOT, FrameChecks, oracle, run_game

TABLE = json.loads((ROOT / "fixtures" / "catch_up.json").read_text(encoding="utf-8"))["attackers"]


def gain(share):
    return share / (1 - share)


def one_block_ahead(share, depth):
    mean = depth * gain(share)
    return sum(math.exp(-mean) * mean**k / math.factorial(k) * gain(share) ** max(0, depth + 1 - k) for k in range(depth + 50))


# What a hurried student may write instead of the right sum. These two are wrong for every attacker.
CARELESS = {
    "the attacker starts to mine only after the wait": lambda share, depth: gain(share) ** depth,
    "the attacker must get one block ahead": one_block_ahead,
}


class ConsensusArenaTests(FrameChecks, unittest.TestCase):
    EXERCISE = "catch-up"
    SOLUTION = STARTER = "catch_up.py"
    # This program forgets the blocks that the attacker finds while the merchant waits.
    CONTROL = ("max(0, z - k)", "z")
    WRONG_ITEMS = ("0.5", None, True, [0.5], {"chance": 0.5})

    def wrong(self, answer):
        return answer / 2

    def test_the_tables_of_the_bitcoin_paper_are_reproduced(self):
        attackers = [{name: one[name] for name in ("attacker_share", "confirmations")} for one in TABLE]
        game = oracle.create_game(self.EXERCISE, attackers)
        predicted = self.program()(run_game.open_oracle(game)[0])
        for one, prediction, outcome in zip(TABLE, predicted, oracle.replay(attackers), strict=True):
            with self.subTest(one["why"]):
                self.assertAlmostEqual(prediction, one["chance"], 7)
                self.assertAlmostEqual(oracle.true_chance(one["attacker_share"], one["confirmations"]), one["chance"], 7)
                self.assertTrue(oracle.RULES.agrees(one["chance"], outcome.answer))
        self.assertTrue(game.finish([one["chance"] for one in TABLE]).won)

    def test_the_interval(self):
        # Wilson, by hand for 50 of 100 and z = 1.96: (0.5 +- 0.0962) after the correction.
        low, high = oracle.interval(0.5, 100, 1.96)
        self.assertAlmostEqual(low, 0.4038, 4)
        self.assertAlmostEqual(high, 0.5962, 4)
        for prediction, rate, right in ((1, 1, True), (0.997, 1, False), (1.001, 1, False), (0.2, 0.2195, True),
                                        (0.2, 0.2205, False), (0.02, 0.0268, True), (0.02, 0.0272, False), (0, 0.003, False)):
            self.assertEqual(oracle.RULES.agrees(prediction, rate), right, (prediction, rate))

    def test_a_right_prediction_misses_less_than_once_in_300000_attackers(self):
        def miss(chance):
            """Exact: add up the binomial chances of all counts whose interval leaves out the true chance."""
            n, total = oracle.RACES, 0.0
            for wins in range(n + 1):
                if abs(wins - n * chance) < 4.9 * math.sqrt(n * chance * (1 - chance)):
                    continue  # surely inside
                if abs(wins - n * chance) > 12 * math.sqrt(n * chance * (1 - chance)):
                    continue  # too rare to matter
                if not oracle.RULES.agrees(chance, wins / n):
                    total += math.exp(math.lgamma(n + 1) - math.lgamma(wins + 1) - math.lgamma(n - wins + 1)
                                      + wins * math.log(chance) + (n - wins) * math.log1p(-chance))
            return total

        for chance in (0.02, 0.05, 0.1, 0.3, 0.5, 0.9):
            self.assertLess(miss(chance), 1 / 300_000, chance)

    def test_the_careless_formulas_are_far_from_the_truth(self):
        def luck(formula, attacker):
            """How many standard deviations of luck this formula needs to be counted as right."""
            true, wrong = oracle.true_chance(*attacker), formula(*attacker)
            distance = abs(true - wrong) * math.sqrt(oracle.RACES)
            return (distance - oracle.WIDTH * math.sqrt(wrong * (1 - wrong))) / math.sqrt(true * (1 - true))

        for name, formula in CARELESS.items():
            self.assertGreater(min(luck(formula, one) for one in oracle.FITTING), 5, name)
        self.assertGreater(min(luck(oracle.average_only, one) for one in oracle.TELLING), 5)

    def test_the_games(self):
        for _ in range(500):
            attackers = [(one["attacker_share"], one["confirmations"]) for one in oracle.draw_attackers()]
            self.assertEqual(len(set(attackers)), 6)
            self.assertEqual(sum(share > 0.5 for share, _ in attackers), 1)
            self.assertTrue(any(one in oracle.TELLING for one in attackers))
            for share, depth in attackers:
                self.assertTrue(1 <= depth <= 10 and (share > 0.5 or 0.02 <= oracle.true_chance(share, depth) <= 0.9))


if __name__ == "__main__":
    unittest.main()
