import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/catch_up.json';
import { attackerSuccess } from '../race/nakamoto';
import { carelessChances, createCatchUpGame, drawAttackers, interval, isClearlyWrong, race, rules, type Attacker } from './catch-up';

/** Chances from the paper's tables, and three worked out by hand. The Python kit reproduces the same file. */
const known = fixture.attackers as (Attacker & { chance: number; why: string })[];

/** A student's program, written again here from section 11 of the paper. */
const predict = (info: { attackers: Attacker[] }, attackerMinesDuringTheWait = true): number[] => info.attackers.map(({ attacker_share: q, confirmations: z }) => {
  if (q >= 0.5) return 1;
  const step = q / (1 - q);
  if (!attackerMinesDuringTheWait) return step ** z;
  let total = 0;
  let weight = Math.exp(-z * step);
  for (let blocks = 0; blocks < 80; blocks += 1) {
    total += weight * step ** Math.max(0, z - blocks);
    weight *= (z * step) / (blocks + 1);
  }
  return total;
});

describe('Catch-up Challenge', () => {
  it('measures every chance of the paper and of the hand calculation, race by race', () => {
    expect(known).toHaveLength(8);
    for (const { chance, why, ...one } of known) {
      expect(rules.agrees(chance, race(one).answer), why).toBe(true);
      expect(predict({ attackers: [one] })[0], why).toBeCloseTo(chance, 6);
    }
  });

  it('gives the program the shares and the waits, and nothing about the outcome', async () => {
    const attackers = known.slice(0, 6).map(({ attacker_share, confirmations }) => ({ attacker_share, confirmations }));
    expect(await createCatchUpGame(attackers).oracles.info!(null)).toEqual({ races: 10_000, interval_width: 5, attackers });
  });

  it('is won in fresh games with the sum of the paper, and never without the blocks of the wait', async () => {
    for (let trial = 0; trial < 8; trial += 1) {
      const attackers = drawAttackers();
      const game = createCatchUpGame(attackers);
      const info = await game.oracles.info!(null) as unknown as { attackers: Attacker[] };
      expect(await game.finish(game.parseResult(predict(info)))).toMatchObject({ won: true, title: 'All 6 predictions are right' });
      const careless = createCatchUpGame(attackers);
      const lost = await careless.finish(careless.parseResult(predict(info, false)));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(/^Your program predicted a success chance of 0\.\d{4}\. With \d+% of the hash power against \d+ confirmations?, the attacker caught up in \d+ of 10000 races/);
    }
  }, 30_000);

  it('draws one majority and five minorities, and all careless formulas are clearly wrong somewhere', () => {
    for (let draw = 0; draw < 500; draw += 1) {
      const attackers = drawAttackers();
      const minorities = attackers.filter((one) => one.attacker_share < 0.5);
      expect(minorities).toHaveLength(5);
      expect(attackers).toHaveLength(6);
      expect(new Set(minorities.map((one) => JSON.stringify(one))).size).toBe(5);
      for (const rule of ['forgetsTheWait', 'mustGetOneAhead', 'onlyTheAverage']) {
        expect(minorities.some((one) => isClearlyWrong(carelessChances(one)[rule]!, attackerSuccess(one.attacker_share, one.confirmations))), rule).toBe(true);
      }
    }
  });

  it('accepts exactly the predictions that fit the measured rate, and refuses other items', () => {
    const { lo, hi } = interval(0.1);
    expect([lo, hi].map((end) => Number(end.toFixed(4)))).toEqual([0.086, 0.116]);
    expect(rules.agrees(lo, 0.1) && rules.agrees(hi, 0.1)).toBe(true);
    expect(rules.agrees(lo - 0.0001, 0.1) || rules.agrees(hi + 0.0001, 0.1)).toBe(false);
    expect(rules.agrees(1, 1)).toBe(true);
    for (const wrong of ['0.5', null, true, [0.5], Number.NaN]) expect(() => rules.read(wrong, 3)).toThrow(/^Item 3 of your list is not a number\./);
  });
});
