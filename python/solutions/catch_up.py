import math


def chance(q, z):
    p = 1 - q
    if q >= p:
        return 1.0  # the attacker is at least as fast as everyone else, and catches up in the end
    gain = q / p    # the chance that the attacker ever gains one more block on the public chain
    mean = z * gain
    total = 0.0
    # While the merchant waits for z blocks, the attacker is mining too, and finds k blocks.
    # k is a Poisson number. Large k are so rare that the sum can stop at z + 50.
    for k in range(z + 50):
        poisson = math.exp(-mean) * mean**k / math.factorial(k)
        still_behind = max(0, z - k)
        total += poisson * gain**still_behind
    return total


def predict(scenario) -> list[float]:
    return [chance(one["attacker_share"], one["confirmations"]) for one in scenario.info()["attackers"]]
