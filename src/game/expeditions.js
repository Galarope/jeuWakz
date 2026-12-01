import { BALANCE } from './balance.js';
import { CHARACTERS } from './characters.js';

// goldSeconds : or rapporté, exprimé en secondes de production de la guilde au moment du départ.
// Les courtes expéditions rapportent plus d'or à l'heure, les longues rapportent des reliques.
export const EXPEDITIONS = [
  {
    id: 'egouts',
    name: 'Patrouille des égouts',
    description: 'Une promenade humide, mais vite pliée.',
    duration: 15 * 60,
    teamSize: 1,
    goldSeconds: 60,
    relics: 0,
  },
  {
    id: 'tresor',
    name: 'Chasse au trésor',
    description: 'La carte est tachée, la croix est nette.',
    duration: 3600,
    teamSize: 2,
    goldSeconds: 3 * 60,
    relics: 0,
  },
  {
    id: 'crypte',
    name: 'La crypte oubliée',
    description: "Personne n'en est revenu. Personne n'y est allé non plus.",
    duration: 4 * 3600,
    teamSize: 3,
    goldSeconds: 10 * 60,
    relics: 1,
  },
  {
    id: 'quete',
    name: 'Quête légendaire',
    description: 'Idéale pour la nuit : les bardes en parleront au réveil.',
    duration: 8 * 3600,
    teamSize: 5,
    goldSeconds: 16 * 60,
    relics: 2,
  },
];

export function findExpedition(id) {
  return EXPEDITIONS.find((expedition) => expedition.id === id);
}

export function expeditionSlots(counts) {
  const recruited = counts.filter((count) => count > 0).length;
  return BALANCE.expeditionSlots.filter((needed) => recruited >= needed).length;
}

export function busyHeroes(expeditions) {
  return new Set(expeditions.flatMap((expedition) => expedition.team));
}

/** Bonus d'or d'une équipe : plus ses héros ont d'exemplaires, mieux elle fouille. */
export function teamBonus(team, counts) {
  if (!team.length) return 0;
  const average = team.reduce((sum, index) => sum + counts[index], 0) / team.length;
  return Math.min(BALANCE.teamBonusMax, average * BALANCE.teamBonusPerCopy);
}

/** Les héros libres les plus nombreux, donc les plus rentables. */
export function bestTeam(size, counts, expeditions) {
  const busy = busyHeroes(expeditions);
  return counts
    .map((count, index) => ({ count, index }))
    .filter(({ count, index }) => count > 0 && !busy.has(index))
    .sort((a, b) => b.count - a.count || b.index - a.index)
    .slice(0, size)
    .map(({ index }) => index);
}

export function expeditionGold(expedition, team, counts, dps) {
  return dps * expedition.goldSeconds * (1 + teamBonus(team, counts));
}

export function isValidExpedition(entry) {
  return Boolean(
    entry &&
      findExpedition(entry.type) &&
      Array.isArray(entry.team) &&
      entry.team.every((index) => CHARACTERS[index]) &&
      Number.isFinite(entry.endsAt) &&
      Number.isFinite(entry.gold),
  );
}

export function sendExpedition(state, { expedition: type, team, now }, dps, durationFactor = 1) {
  const expedition = findExpedition(type);
  const busy = busyHeroes(state.expeditions);
  const allowed =
    expedition &&
    state.expeditions.length < expeditionSlots(state.counts) &&
    team.length === expedition.teamSize &&
    new Set(team).size === team.length &&
    team.every((index) => state.counts[index] > 0 && !busy.has(index));
  if (!allowed) return state;

  const entry = {
    // Un héros ne peut être que dans une équipe : le premier suffit à l'identifier.
    id: team[0],
    type,
    team,
    duration: expedition.duration * durationFactor,
    endsAt: now + expedition.duration * durationFactor * 1000,
    // Fixé au départ : la récompense annoncée est celle qui sera versée.
    gold: expeditionGold(expedition, team, state.counts, dps),
  };
  return { ...state, expeditions: [...state.expeditions, entry] };
}

export function claimExpedition(state, { id, now }) {
  const entry = state.expeditions.find((item) => item.id === id);
  if (!entry || entry.endsAt > now) return state;

  const { relics } = findExpedition(entry.type);
  return {
    ...state,
    score: state.score + entry.gold,
    relics: Math.min(BALANCE.relicMax, state.relics + relics),
    expeditions: state.expeditions.filter((item) => item !== entry),
  };
}

/** Abandon : l'équipe revient tout de suite, sans récompense. */
export function recallExpedition(state, id) {
  return { ...state, expeditions: state.expeditions.filter((item) => item.id !== id) };
}
