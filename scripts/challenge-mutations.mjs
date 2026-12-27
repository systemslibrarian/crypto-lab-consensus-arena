/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/catch-up.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "measures every chance of the paper and of the hand calculation, race by race";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "accepts exactly the predictions that fit the measured rate, and refuses other items",
    before: "return prediction >= lo - 1e-9 && prediction <= hi + 1e-9;",
    after: "return prediction >= lo - 1e-9;" },
  // The lab's own outcome.
  { name: "the attacker's share is counted as the honest share", owner: byHand,
    before: "simulateRace(q, z, RACES",
    after: "simulateRace(1 - q, z, RACES" },
  { name: "the merchant waits for one block less", owner: byHand,
    before: "simulateRace(q, z, RACES",
    after: "simulateRace(q, z - 1, RACES" },
  { name: "the rate counts the races that the attacker lost", owner: byHand,
    before: "const rate = wins / RACES;",
    after: "const rate = 1 - wins / RACES;" },
];
