"""The Consensus Arena game: six merchants, six attackers, and thousands of races between two chains.

Your job is to predict how often each attacker catches up with the public chain.

This file is a separate Python version of the game on the page. It plays the races of section 11 of
the Bitcoin paper block by block, as the page does.
"""

import math
import secrets
from bisect import bisect_right
from itertools import accumulate, chain

from labkit.scenario import Game, Outcome, Round, Rules, shuffled

EXERCISES = ("catch-up",)
RACES = 10_000      # played for each attacker
WIDTH = 5           # the interval reaches 5 standard deviations to both sides
MINORITIES = 5      # attackers with less than half of the hash power; one more has the majority
SHARES, DEPTHS = range(5, 41), range(1, 11)  # shares of the hash power in percent; confirmations
MAJORITIES = range(55, 71)
CHANCES = (0.02, 0.9)  # only attackers with a true chance in this range are drawn
SHAPE = "the part of the races that the attacker wins, from 0 to 1, for example 0.25."


# ---------- The rules ----------

def interval(rate, races=RACES, z=WIDTH):
    """The Wilson interval: every chance that fits the measured rate within z standard deviations."""
    scale = 1 + z * z / races
    center = rate + z * z / (2 * races)
    radius = z * math.sqrt(rate * (1 - rate) / races + z * z / (4 * races * races))
    return (center - radius) / scale, (center + radius) / scale


def _read(item, place):
    if isinstance(item, bool) or not isinstance(item, (int, float)):
        raise TypeError(f"Item {place} of your list is not a number. Return {SHAPE}")
    return float(item)


def _agrees(prediction, rate):
    low, high = interval(rate)
    return low - 1e-9 <= prediction <= high + 1e-9


RULES = Rules("attacker", f"each is {SHAPE}", _read, _agrees, lambda prediction: f"a success chance of {prediction:.4f}")


# ---------- Drawing the attackers ----------

def true_chance(share, depth):
    """The sum of section 11, before the paper rearranges it. Used only to choose the attackers."""
    if share >= 0.5:
        return 1.0
    step = share / (1 - share)
    mean, total = depth * step, 0.0
    for blocks in range(depth + 60):
        total += math.exp(-mean) * mean**blocks / math.factorial(blocks) * step ** max(0, depth - blocks)
    return total


FITTING = [(share / 100, depth) for share in SHARES for depth in DEPTHS
           if CHANCES[0] <= true_chance(share / 100, depth) <= CHANCES[1]]


def average_only(share, depth):
    """A careless formula: as if every attacker made exactly the average progress during the wait."""
    step = share / (1 - share)
    return min(1.0, step ** (depth - depth * step))


def is_telling(share, depth):
    """For a few attackers `average_only` is right by accident. This one is not among them."""
    true, careless = true_chance(share, depth), average_only(share, depth)
    return abs(careless - true) * math.sqrt(RACES) > 2 * WIDTH * math.sqrt(max(one * (1 - one) for one in (true, careless)))


TELLING = [one for one in FITTING if is_telling(*one)]


def draw_attackers():
    """Five different attackers with a minority of the hash power and one with the majority, in any order."""
    chosen = [(secrets.choice(MAJORITIES) / 100, secrets.choice(DEPTHS)), secrets.choice(TELLING)]
    while len(chosen) < MINORITIES + 1:
        one = secrets.choice(FITTING)
        if one not in chosen:
            chosen.append(one)
    return [{"attacker_share": share, "confirmations": depth} for share, depth in shuffled(chosen)]


# ---------- Playing the races ----------

LOST = 20  # at this distance the kit draws the small rest of the chance at once; the page does so at 200


def words():
    """Fresh random numbers from 0 to 2^32 - 1, without end."""
    return chain.from_iterable(iter(lambda: memoryview(secrets.token_bytes(1 << 16)).cast("I"), None))


def play_races(share, depth, races=RACES):
    """Count the races in which the secret chain draws level with the public chain."""
    draw, full = words(), 2**32
    step = share / (1 - share)
    mean = depth * step
    # The attacker's blocks while the honest chain finds `depth` blocks: a Poisson number with this mean.
    poisson = list(accumulate(math.exp(-mean) * mean**blocks / math.factorial(blocks) for blocks in range(100)))
    attackers_block = share * full  # a draw below this means that the attacker finds the next block
    wins = 0
    for _ in range(races):
        behind = depth - bisect_right(poisson, next(draw) / full)
        while 0 < behind < LOST:
            behind += -1 if next(draw) < attackers_block else 1
        # From this far behind, the attacker ever gains `behind` blocks with the chance step ** behind.
        wins += behind <= 0 or next(draw) / full < step**behind
    return wins


def replay(attackers):
    outcomes = []
    for one in attackers:
        share, depth = one["attacker_share"], one["confirmations"]
        rate = play_races(share, depth) / RACES
        low, high = interval(rate)
        end = ("With more than half of the hash power, waiting does not help." if share > 0.5
               else f"Predictions from {low:.4f} to {high:.4f} fit this result.")
        outcomes.append(Outcome(rate, f"With {share:.0%} of the hash power against {depth} confirmation{'s' * (depth > 1)}, "
                                      f"the attacker caught up in {round(rate * RACES)} of {RACES} races, a rate of {rate:.4f}. {end}"))
    return outcomes


def create_game(exercise, attackers=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    attackers = attackers or draw_attackers()
    info = {"races": RACES, "interval_width": WIDTH, "attackers": attackers}
    names = [f"attacker {number}" for number in range(1, len(attackers) + 1)]
    return Game(RULES, Round(info, names, lambda: replay(attackers)))
