// Prestige : sceller le donjon recommence la descente contre des éclats d'âme, dépensés en talents.
import { BALANCE } from './balance.js';
import { BOSSES } from './bosses.js';

// Le niveau n d'un talent coûte cost × n éclats. Les identifiants sont enregistrés.
export const TALENTS = [
  {
    id: 'lames',
    name: 'Lames affûtées',
    max: 20,
    cost: 2,
    step: 0.25,
    effect: (value) => `+${percent(value)} de dégâts`,
  },
  {
    id: 'poigne',
    name: "Poigne d'acier",
    max: 10,
    cost: 1,
    step: 0.5,
    effect: (value) => `+${percent(value)} de dégâts par clic`,
  },
  {
    id: 'marchandage',
    name: 'Marchandage',
    max: 10,
    cost: 2,
    step: 0.03,
    effect: (value) => `héros ${percent(value)} moins chers`,
  },
  {
    id: 'bourse',
    name: 'Bourse de départ',
    max: 5,
    cost: 1,
    step: 1,
    effect: (level) =>
      `${startingGold(level).toLocaleString('fr-FR')} pièces d'or au début d'une descente`,
  },
  {
    id: 'veilleurs',
    name: 'Veilleurs de nuit',
    max: 5,
    cost: 2,
    step: 0.1,
    effect: (value) => `${percent(BALANCE.awayRate + value)} de la production en votre absence`,
  },
  {
    id: 'cartes',
    name: 'Cartes annotées',
    max: 5,
    cost: 2,
    step: 0.08,
    effect: (value) => `expéditions ${percent(value)} plus courtes`,
  },
];

function percent(ratio) {
  return `${Math.round(ratio * 100)} %`;
}

export function createLegacy() {
  return {
    seals: 0, // donjons scellés
    shards: 0, // éclats d'âme à dépenser
    earned: 0, // éclats gagnés au total
    talents: {},
    heroes: [], // héros recrutés lors des descentes précédentes, pour le bestiaire
    bestLevel: 1,
    defeats: BOSSES.map(() => 0), // boss vaincus lors des descentes précédentes
  };
}

export function talentLevel(legacy, id) {
  return legacy?.talents[id] ?? 0;
}

const bonus = (legacy, id) =>
  talentLevel(legacy, id) * TALENTS.find((talent) => talent.id === id).step;

export const damageFactor = (legacy) => 1 + bonus(legacy, 'lames');
export const clickFactor = (legacy) => 1 + bonus(legacy, 'poigne');
export const priceFactor = (legacy) => 1 - bonus(legacy, 'marchandage');
export const awayRate = (legacy) => BALANCE.awayRate + bonus(legacy, 'veilleurs');
export const durationFactor = (legacy) => 1 - bonus(legacy, 'cartes');

export function startingGold(level) {
  return level ? BALANCE.purseGold * Math.pow(BALANCE.purseStep, level - 1) : 0;
}

export function talentCost(talent, level) {
  return level < talent.max ? talent.cost * (level + 1) : null;
}

/** Éclats que rapporterait un sceau avec ce nombre de héros recrutés. */
export function shardsFor(recruited) {
  if (recruited < BALANCE.sealHeroes) return 0;
  return Math.floor((recruited - BALANCE.shardOffset) ** 2 / BALANCE.shardDivisor);
}

/** Nombre de fois où le boss n°i a été vaincu pendant une descente : ils reviennent en boucle. */
function runDefeats(index, bossLevel) {
  return Math.floor((bossLevel - 1 + BOSSES.length - 1 - index) / BOSSES.length);
}

export function bossDefeats(index, { bossLevel, legacy }) {
  return legacy.defeats[index] + runDefeats(index, bossLevel);
}

export function totalDefeats({ bossLevel, legacy }) {
  return legacy.defeats.reduce((sum, count) => sum + count, bossLevel - 1);
}

/** Un boss est connu dès qu'on l'a rencontré, quelle que soit la descente. */
export function bossSeen(index, { bossLevel, legacy }) {
  return Math.max(bossLevel, legacy.bestLevel) > index;
}

export function heroKnown(index, { counts, legacy }) {
  return counts[index] > 0 || legacy.heroes.includes(index);
}

/** Ce que l'on garde d'une descente au moment de sceller le donjon. */
export function nextLegacy(state, shards) {
  const { legacy, counts, bossLevel } = state;
  return {
    ...legacy,
    seals: legacy.seals + 1,
    shards: legacy.shards + shards,
    earned: legacy.earned + shards,
    heroes: counts.map((_, index) => index).filter((index) => heroKnown(index, state)),
    bestLevel: Math.max(legacy.bestLevel, bossLevel),
    defeats: legacy.defeats.map((_, index) => bossDefeats(index, state)),
  };
}

export function buyTalent(state, id) {
  const talent = TALENTS.find((item) => item.id === id);
  if (!talent) return state;
  const { legacy } = state;
  const level = talentLevel(legacy, id);
  const cost = talentCost(talent, level);
  if (cost === null || legacy.shards < cost) return state;
  return {
    ...state,
    legacy: {
      ...legacy,
      shards: legacy.shards - cost,
      talents: { ...legacy.talents, [id]: level + 1 },
    },
  };
}

const whole = (value, max = Infinity) =>
  Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0;

/** Relit un héritage enregistré ; les parties d'avant le prestige n'en ont pas. */
export function restoreLegacy(saved, heroCount) {
  const fresh = createLegacy();
  if (!saved) return fresh;
  const heroes = Array.isArray(saved.heroes) ? saved.heroes : [];
  return {
    seals: whole(saved.seals),
    shards: whole(saved.shards),
    earned: whole(saved.earned),
    talents: Object.fromEntries(
      TALENTS.map((talent) => [talent.id, whole(saved.talents?.[talent.id], talent.max)]).filter(
        ([, level]) => level > 0,
      ),
    ),
    heroes: heroes.filter((index) => Number.isInteger(index) && index >= 0 && index < heroCount),
    bestLevel: whole(saved.bestLevel) || 1,
    defeats: fresh.defeats.map((_, index) => whole(saved.defeats?.[index])),
  };
}
