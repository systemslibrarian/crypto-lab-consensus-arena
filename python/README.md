# Consensus Arena Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-consensus-arena/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/catch_up.py` and read it. It prints the six attackers of each game.
2. Run it. It says that no attacker ever succeeds, so it wins no games yet.

   ```sh
   python3 run_game.py starters/catch_up.py
   ```

3. Replace the TODO by your own formula.

On Windows, type `py` instead of `python3`.

## The exercise

A merchant ships the goods when a payment is a number of blocks deep. The attacker who paid is secretly
mining another chain, from the block before the payment. How likely is it that the secret chain ever
catches up?

`scenario.info()` returns a dictionary:

| Name | Value |
| --- | --- |
| `races` | how many races the lab plays for each attacker, always 10000 |
| `interval_width` | how many standard deviations wide the interval is to each side, always 5 |
| `attackers` | a list of six attackers, each with `attacker_share` and `confirmations` |

`attacker_share` is the attacker's part of all the hash power, from 0 to 1. `confirmations` is the number
of blocks for which the merchant waits.

This is the model of section 11 of the
[Bitcoin paper](https://doi.org/10.2139/ssrn.3440802). With q for the attacker's share, p = 1 - q and z
for the confirmations, the attacker finds a random number of blocks while the merchant waits. It is a
Poisson number with the mean z * q / p. After that, each new block belongs to the attacker with the
chance q. The attacker wins as soon as the secret chain is as long as the public one.

`predict(scenario)` must return a list of six chances from 0 to 1, in the order of the attackers.

The lab plays 10000 races and draws a Wilson interval around the measured rate. A prediction is right
when it lies inside this interval. You win a game when all six predictions are right. Five attackers
have at most 40 percent of the hash power, and one has the majority.

A right formula practically never loses by bad luck. The interval is 5 standard deviations wide to each
side, and a true chance falls outside about once in 1.5 million attackers. The interval that is usually
printed, with 95 percent, would leave out one true chance in 20.

You may call `scenario.info()` up to 8 times per game. `run_game.py` prints what happened in each
game, then your success rate with a 95% interval. Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The measurement runs only after your answer is in. Your program may use 4 seconds for each game. An
error, a broken rule or more time than that ends the whole run, and the stopped game is not a win and
not a loss.

## One difference from the page

When the attacker falls 200 blocks behind, the page stops the race and draws the small chance that is
left at once. This kit does the same at 20 blocks, because Python is slower. The kit also plays the
races of the attacker with the majority, while the page reports the certain result without playing.
The chances are the same.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the drawing of the game and the simulation.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.
