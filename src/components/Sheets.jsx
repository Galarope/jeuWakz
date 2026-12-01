import { BOSSES } from '../game/bosses.js';
import { CHARACTERS } from '../game/characters.js';
import { busyHeroes } from '../game/expeditions.js';
import { formatNumber, getStats, heroDps, nextMilestone } from '../game/logic.js';
import { BOSS_LORE, HERO_LORE } from '../game/lore.js';
import { bossDefeats } from '../game/prestige.js';
import { BossPortrait } from './Bestiary.jsx';
import Modal from './Modal.jsx';

const ART = `${import.meta.env.BASE_URL}art`;

export function Facts({ items }) {
  return (
    <dl className="facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const closeButton = (onClose) => (
  <button type="button" className="btn btn--primary" onClick={onClose}>
    Fermer
  </button>
);

export function HeroSheet({ index, state, onClose }) {
  const character = CHARACTERS[index];
  const count = state.counts[index];
  const { dps, multiplier } = getStats(state);
  const production = heroDps(index, count) * multiplier;
  const share = dps ? (production / dps) * 100 : 0;
  const milestone = nextMilestone(count);

  return (
    <Modal title={character.name} onClose={onClose} actions={closeButton(onClose)}>
      <img
        className="sheet__portrait"
        src={`${ART}/heroes/${character.sprite}.png`}
        alt=""
        width="128"
        height="128"
      />
      <p>{HERO_LORE[character.sprite]}</p>
      {character.firstBuyMessage && <p className="sheet__quote">{character.firstBuyMessage}</p>}
      <Facts
        items={[
          ['Recrue', `n° ${index + 1}`],
          ['Exemplaires', count],
          ['Dégâts par seconde', formatNumber(production)],
          [
            'Part de la guilde',
            share > 0 && share < 0.1
              ? 'moins de 0,1 %'
              : `${share.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`,
          ],
          ['Prochain palier', milestone ? `${milestone} exemplaires` : 'tous atteints'],
          ['Activité', busyHeroes(state.expeditions).has(index) ? 'en expédition' : 'au donjon'],
        ]}
      />
    </Modal>
  );
}

export function BossSheet({ index, state, onClose }) {
  const boss = BOSSES[index];
  return (
    <Modal title={boss.name} onClose={onClose} actions={closeButton(onClose)}>
      <BossPortrait boss={boss} />
      <p>{BOSS_LORE[boss.sprite]}</p>
      <Facts
        items={[
          ['Premier étage', index + 1],
          ['Revient tous les', `${BOSSES.length} étages`],
          ['Fois vaincu', bossDefeats(index, state)],
          // Les gardiens tombent sur les multiples de 10 : toujours le même boss.
          ['Rôle', (index + 1) % BOSSES.length === 0 ? 'gardien' : 'boss ordinaire'],
        ]}
      />
    </Modal>
  );
}
