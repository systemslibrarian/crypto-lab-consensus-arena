import './style.css';
import { renderIntroPanel } from './ui/introPanel';
import { renderMinePanel } from './ui/minePanel';
import { renderRacePanel } from './ui/racePanel';
import { renderSelfishPanel } from './ui/selfishPanel';
import { renderQuorumPanel } from './ui/quorumPanel';
import { renderStakePanel } from './ui/stakePanel';

type PanelKey = 'intro' | 'mine' | 'race' | 'selfish' | 'quorum' | 'stake' | 'challenge';

const renderers: Record<PanelKey, (root: HTMLElement) => void> = {
  intro: renderIntroPanel,
  mine: renderMinePanel,
  race: renderRacePanel,
  selfish: renderSelfishPanel,
  quorum: renderQuorumPanel,
  stake: renderStakePanel,
  challenge: () => {}, // filled below, by its own part of the bundle
};
const rendered = new Set<PanelKey>();

function panelEl(key: PanelKey): HTMLElement {
  return document.getElementById(`panel-${key}`) as HTMLElement;
}

function ensureRendered(key: PanelKey): void {
  if (rendered.has(key)) return;
  renderers[key](panelEl(key));
  rendered.add(key);
}

function selectTab(key: PanelKey): void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn'));
  for (const tab of tabs) {
    const isActive = tab.dataset.panel === key;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    tab.classList.toggle('active', isActive);
    panelEl(tab.dataset.panel as PanelKey).hidden = !isActive;
  }
  ensureRendered(key);
}

function wireTabs(): void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn'));
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.panel as PanelKey;
      selectTab(key);
      // A click also brings the panel's top to just under the sticky top bar (its scroll-margin-top).
      panelEl(key).scrollIntoView({ block: 'start' });
    });
    // Roving-tabindex arrow-key navigation across the tablist (WAI-ARIA pattern).
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        tabs[next].focus();
        selectTab(tabs[next].dataset.panel as PanelKey);
      }
    });
  });
}

wireTabs();
selectTab('intro');

// The Challenge brings the shared student workspace, which is larger than the rest of the lab, so it
// is loaded after the first panel. A link to #challenge and an old #share= link open its tab.
void import('./student-challenge').then(({ mountConsensusArenaChallenge }) =>
  mountConsensusArenaChallenge(document.getElementById('challenge')!, () => selectTab('challenge')),
);
