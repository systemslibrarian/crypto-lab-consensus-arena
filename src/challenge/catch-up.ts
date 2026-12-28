/**
 * Challenge game: predict how often an attacker takes back a payment.
 *
 * Every game has six merchants who wait for some confirmations, and six attackers with different
 * shares of the hash power. The student predicts how often each attacker catches up. Then the lab
 * plays 10,000 races for each attacker with the simulation of the double-spend exhibit, and a
 * prediction is right when it lies inside the interval around the measured rate.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';

import { attackerSuccess, simulateRace } from '../race/nakamoto';
import { DEFAULT_RNG, wilson } from '../rng';
import { createScenarioGame, pick, shuffled, type Outcome, type ScenarioRules } from './scenario-game';

/** Races played for each attacker. */
export const RACES = 10_000;
/** The interval reaches this many standard deviations to both sides, so bad luck does not decide a game. */
export const WIDTH = 5;
const MINORITIES = 5;

export interface Attacker {
  /** The attacker's share of the hash power, q in the exhibit. */
  readonly attacker_share: number;
  /** The blocks that the merchant waits for, z in the exhibit. */
  readonly confirmations: number;
}

const SHAPE = 'the part of the races that the attacker wins, from 0 to 1, for example 0.25.';

export function interval(rate: number): { lo: number; hi: number } {
  return wilson(Math.round(rate * RACES), RACES, WIDTH);
}

export const rules: ScenarioRules<number> = {
  exercise: 'catch-up',
  noun: 'attacker',
  shape: `each is ${SHAPE}`,
  read(item, place) {
    if (typeof item !== 'number' || !Number.isFinite(item)) throw new Error(`Item ${place} of your list is not a number. Return ${SHAPE}`);
    return item;
  },
  agrees(prediction, rate) {
    const { lo, hi } = interval(rate);
    return prediction >= lo - 1e-9 && prediction <= hi + 1e-9;
  },
  say: (chance) => `a success chance of ${chance.toFixed(4)}`,
  toWire: (chance) => chance,
};

/* ---------- Drawing the attackers ---------- */

/** What three careless formulas say about an attacker with a minority of the hash power. */
export function carelessChances({ attacker_share: q, confirmations: z }: Attacker): Record<string, number> {
  const step = q / (1 - q);
  const mean = z * step;
  let oneAhead = 0;
  let weight = Math.exp(-mean);
  for (let blocks = 0; blocks < z + 60; blocks += 1) {
    oneAhead += weight * step ** Math.max(0, z + 1 - blocks);
    weight *= mean / (blocks + 1);
  }
  return { forgetsTheWait: step ** z, mustGetOneAhead: oneAhead, onlyTheAverage: Math.min(1, step ** (z - mean)) };
}

/** True when a careless chance is so far from the true one that luck cannot hide it. */
export function isClearlyWrong(careless: number, chance: number): boolean {
  const spread = Math.sqrt(Math.max(careless * (1 - careless), chance * (1 - chance)) / RACES);
  return Math.abs(careless - chance) > 2 * WIDTH * spread;
}

const upTo = (first: number, last: number): number[] => Array.from({ length: last - first + 1 }, (_, place) => first + place);
const chanceOf = (one: Attacker): number => attackerSuccess(one.attacker_share, one.confirmations);
/** Attackers with a minority whose true chance is neither tiny nor almost certain. */
const FITTING = upTo(5, 40)
  .flatMap((percent) => upTo(1, 10).map((confirmations): Attacker => ({ attacker_share: percent / 100, confirmations })))
  .filter((one) => chanceOf(one) >= 0.02 && chanceOf(one) <= 0.9);
/** For a few attackers the average gives the right chance by accident. These are not among them. */
const TELLING = FITTING.filter((one) => isClearlyWrong(carelessChances(one).onlyTheAverage!, chanceOf(one)));

/** Five different attackers with a minority of the hash power and one with the majority, in any order. */
export function drawAttackers(): Attacker[] {
  const minorities = [pick(TELLING)];
  while (minorities.length < MINORITIES) minorities.push(pick(FITTING.filter((one) => !minorities.includes(one))));
  return shuffled([...minorities, { attacker_share: pick(upTo(55, 70)) / 100, confirmations: pick(upTo(1, 10)) }]);
}

/* ---------- Running it ---------- */

export function race({ attacker_share: q, confirmations: z }: Attacker): Outcome<number> {
  const { wins } = simulateRace(q, z, RACES, DEFAULT_RNG);
  const rate = wins / RACES;
  const { lo, hi } = interval(rate);
  const end = q > 0.5
    ? 'With more than half of the hash power, waiting does not help. This result is certain, so the lab counted the races without playing them.'
    : `Predictions from ${lo.toFixed(4)} to ${hi.toFixed(4)} fit this result.`;
  return {
    answer: rate,
    why: `With ${Math.round(q * 100)}% of the hash power against ${z} confirmation${z === 1 ? '' : 's'}, the attacker caught up in ${wins} of ${RACES} races, a rate of ${rate.toFixed(4)}. ${end}`,
    evidence: { wins, races: RACES, interval: [lo, hi] },
  };
}

/** One fresh game for the browser Challenge. */
export function createCatchUpGame(attackers: readonly Attacker[] = drawAttackers()): StudentGame<number[]> {
  return createScenarioGame(rules, {
    info: { races: RACES, interval_width: WIDTH, attackers: attackers.map((one) => ({ ...one })) },
    names: attackers.map((_, place) => `attacker ${place + 1}`),
    run: async () => {
      const outcomes: Outcome<number>[] = [];
      for (const one of attackers) {
        outcomes.push(race(one));
        await new Promise((resolve) => setTimeout(resolve)); // let the page draw between two attackers
      }
      return outcomes;
    },
  });
}
