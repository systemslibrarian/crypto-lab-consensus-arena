import math


def predict(scenario) -> list[float]:
    info = scenario.info()

    answers = []
    for number, one in enumerate(info["attackers"], 1):
        q = one["attacker_share"]  # the attacker's part of the hash power
        p = 1 - q                  # the honest part
        z = one["confirmations"]   # how many blocks the merchant waits for
        print("attacker", number, "- q =", q, "- z =", z)
        # TODO: how likely is it that the attacker ever catches up?
        # Useful: math.exp(x) and math.factorial(k).
        # For now this says that no attacker ever succeeds.
        answers.append(0.0)

    return answers  # one chance for each attacker, in the same order
