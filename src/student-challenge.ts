import starter from '../python/starters/catch_up.py?raw';
import solution from '../python/solutions/catch_up.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createCatchUpGame } from './challenge/catch-up';

export function mountConsensusArenaChallenge(panel: HTMLElement, reveal: () => void): void {
  mountScenarioPanel(panel, {
    lab: 'consensus-arena',
    level: 'Intermediate',
    goal: 'Predict how often an attacker takes back a payment, from the attacker’s share of the hash power and the number of confirmations.',
    intro:
      'A merchant waits for some blocks before shipping the goods. The attacker who paid is secretly mining another chain in which the money went back. In the Double-spend race you could read the probability from a table. Now you write the calculation yourself, and then the lab plays 10000 races against each of your predictions.',
    rules:
      'Every game has 6 new attackers. Five of them have at most 40 percent of the hash power, and one has the majority. You win a game when all 6 predictions are right. Guessing wins fewer than 1 game in 1000. A right formula does not lose by bad luck: a true chance falls outside the interval about once in a million attackers. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'catch-up',
      label: 'Predict the double-spend race',
      description:
        'There are six attackers, each with a share of the hash power, and six merchants, each with a number of confirmations. An attacker succeeds when the secret chain ever becomes as long as the public one. Your program must predict for each attacker which part of the races succeeds.',
      inputHint:
        'Return a list of 6 numbers from 0 to 1, in the order of the attackers. Write 0.25 for 25 percent.',
      apiHint:
        'def predict(scenario) -> list[float]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "races", "interval_width" and "attackers". Each attacker has "attacker_share", the part of all the hash power, from 0 to 1, and "confirmations", the number of blocks for which the merchant waits.',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. It shows that your formula describes the race that this lab plays. The race has no network delay, and the attacker never gives up. It says nothing about the hash power that anyone has in a real network, or about the cost of an attack.',
      card: {
        construction:
          'Call the attacker’s share q, the honest share p = 1 - q, and the confirmations z. While the honest chain finds z blocks, the attacker finds k blocks. As in the Bitcoin paper, k is a Poisson number with the mean z x q / p. The chance of a value k is exp(-mean) x mean^k / k!.',
        game: 'After the wait, each new block belongs to the attacker with the chance q. The attacker wins as soon as the secret chain is as long as the public one. The lab plays 10000 races and draws an interval of 5 standard deviations around the measured rate. When a result is certain, the lab counts the 10000 races without playing them. Your prediction is right when it lies inside.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'An attacker with less than half of the hash power is d blocks behind. The chance of ever catching up is q / p, multiplied by itself d times. Before you run anything, say why it is wrong to use d = z.',
        notes: [
          'An attacker who finds z blocks or more during the wait has already won.',
          'In every game one attacker has more than half of the hash power.',
          'Section 11 of the paper uses the Poisson number as a good approximation, and the lab does the same. A formula with another distribution for k can fall outside the interval.',
        ],
        links: [
          { href: 'https://doi.org/10.2139/ssrn.3440802', label: 'Nakamoto: Bitcoin, section 11' },
          { href: 'https://doi.org/10.1145/2382196.2382292', label: 'Karame, Androulaki and Capkun: double-spending fast payments' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'Look at every k, not only at the wait.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'The program goes through all numbers k of blocks that the attacker can find during the wait. For each k it takes the chance that this happens and multiplies it with the chance to catch up from z - k blocks behind. Then it adds everything. When k is z or more, the attacker has already caught up, so the second chance is 1. A program that starts the race only after the wait gives chances that are much too small, and it is wrong in every game. With more than half of the hash power the attacker is faster than everyone else together, so the answer is 1 and more confirmations change nothing.',
      createGame: () => createCatchUpGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 numbers, for example <code>return [0.2, 0.05, 1.0, 0.4, 0.13, 0.7]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. Take an attacker with 1 confirmation and work out the chance on paper: only k = 0 can fail.',
        'Write down your six predictions for one game before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Change the solution so that it uses z in place of z - k. Compare the two numbers for one attacker and say what the merchant would believe.',
        'A merchant accepts a risk of at most 1 in 1000. Use your function to find the smallest number of confirmations for attackers with 10, 30 and 40 percent of the hash power, and say what happens at 51 percent.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  }, reveal);
}
