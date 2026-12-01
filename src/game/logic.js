import { BALANCE } from './balance.js';
import { CHARACTERS } from './characters.js';
import {
  claimExpedition,
  isValidExpedition,
  recallExpedition,
  sendExpedition,
} from './expeditions.js';

const SAVE_KEY = 'donjon-save';

const UNITS = [
  [1e33, 'nonillions'],
  [1e30, 'octillions'],
  [1e27, 'septillions'],
  [1e24, 'sextillions'],
  [1e21, 'quintillions'],
  [1e18, 'quadrillions'],
  [1e15, 'trillions'],
  [1e12, 'billions'],
  [1e9, 'milliards'],
  [1e6, 'millions'],
  [1e3, 'K'],
];

export function formatNumber(number) {
  const unit = UNITS.find(([threshold]) => number >= threshold);
  return unit ? `${(number / unit[0]).toFixed(2)} ${unit[1]}` : number.toFixed(2);
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const pad = (n) => String(n).padStart(2, '0');
  if (hours) return minutes ? `${hours} h ${pad(minutes)}` : `${hours} h`;
  if (minutes) return total % 60 ? `${minutes} min ${pad(total % 60)}` : `${minutes} min`;
  return `${total} s`;
}

// Tout se déduit du nombre d'exemplaires et de l'étage : rien ne peut dériver d'une session à l'autre.

export function heroPrice(index, count) {
  const base = BALANCE.heroCost * Math.pow(BALANCE.costStep, index);
  return Math.floor(base * Math.pow(BALANCE.priceGrowth, count));
}

/** Dégâts par seconde de `count` exemplaires d'un héros, paliers compris, hors bonus permanents. */
export function heroDps(index, count) {
  const reached = BALANCE.milestones.filter((m) => count >= m).length;
  return BALANCE.heroDps * Math.pow(BALANCE.dpsStep, index) * count * Math.pow(2, reached);
}

export function nextMilestone(count) {
  return BALANCE.milestones.find((m) => m > count) ?? null;
}

export function isGuardian(level) {
  return level % BALANCE.guardianEvery === 0;
}

export function bossMaxHp(level) {
  const hp = BALANCE.bossHp * Math.pow(BALANCE.bossGrowth, level - 1);
  return Math.round(isGuardian(level) ? hp * BALANCE.guardianHp : hp);
}

/** Multiplicateur de dégâts acquis grâce aux gardiens vaincus. */
export function guardianMultiplier(bossLevel) {
  return 1 + BALANCE.guardianBonus * Math.floor((bossLevel - 1) / BALANCE.guardianEvery);
}

export function getStats({ counts, bossLevel, relics = 0 }) {
  const multiplier = guardianMultiplier(bossLevel) * (1 + BALANCE.relicBonus * relics);
  const base = counts.reduce((sum, count, index) => sum + heroDps(index, count), 0);
  return {
    multiplier,
    dps: base * multiplier,
    clickDamage: (BALANCE.clickBase + BALANCE.clickShare * base) * multiplier,
  };
}

export function createNewGame(now = Date.now()) {
  return {
    score: 0,
    counts: CHARACTERS.map(() => 0),
    bossLevel: 1,
    bossHp: bossMaxHp(1),
    relics: 0,
    expeditions: [],
    time: now, // dernier instant pris en compte
    report: null, // gains à annoncer au retour du joueur
  };
}

/** Chaque point de dégât rapporte une pièce d'or ; un boss vaincu verse en plus une prime. */
function dealDamage(state, amount) {
  const score = state.score + amount;
  const bossHp = state.bossHp - amount;
  if (bossHp > 0) return { ...state, score, bossHp };

  const share = isGuardian(state.bossLevel) ? BALANCE.guardianBounty : BALANCE.bounty;
  const bossLevel = state.bossLevel + 1;
  return {
    ...state,
    score: score + bossMaxHp(state.bossLevel) * share,
    bossLevel,
    bossHp: bossMaxHp(bossLevel),
  };
}

/** Fait avancer le temps. Une longue coupure compte comme une absence, à rendement réduit. */
function advance(state, now) {
  const seconds = (now - state.time) / 1000;
  const next = { ...state, time: now };
  const { dps } = getStats(state);
  if (seconds <= 0 || dps === 0) return next;
  if (seconds <= BALANCE.awayAfter) return dealDamage(next, dps * seconds);

  const gold = dps * Math.min(seconds, BALANCE.awayCap) * BALANCE.awayRate;
  // Plusieurs absences sans fermer le message s'additionnent.
  const report = {
    seconds: seconds + (state.report?.seconds ?? 0),
    gold: gold + (state.report?.gold ?? 0),
  };
  return { ...next, score: next.score + gold, report };
}

function buy(state, index) {
  const price = heroPrice(index, state.counts[index]);
  if (state.score < price) return state;
  const counts = state.counts.slice();
  counts[index]++;
  return { ...state, score: state.score - price, counts };
}

export function gameReducer(state, action) {
  switch (action.type) {
    case 'advance':
      return advance(state, action.now);
    case 'click':
      return dealDamage(state, getStats(state).clickDamage);
    case 'buy':
      return buy(state, action.index);
    case 'sendExpedition':
      return sendExpedition(state, action, getStats(state).dps);
    case 'claimExpedition':
      return claimExpedition(state, action);
    case 'recallExpedition':
      return recallExpedition(state, action.id);
    case 'dismissReport':
      return { ...state, report: null };
    case 'reset':
      return createNewGame(action.now);
    default:
      return state;
  }
}

// Nouvel équilibrage, nouvelle sauvegarde : les anciennes clés ne sont ni lues ni effacées.
export function loadGame() {
  const fresh = createNewGame();
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved) return fresh;
    return {
      ...fresh,
      score: saved.score || 0,
      counts: fresh.counts.map((_, index) => saved.counts?.[index] || 0),
      bossLevel: saved.bossLevel || 1,
      bossHp: saved.bossHp || bossMaxHp(saved.bossLevel || 1),
      relics: saved.relics || 0,
      expeditions: (saved.expeditions || []).filter(isValidExpedition),
      time: saved.time || fresh.time,
    };
  } catch {
    return fresh;
  }
}

export function saveGame({ report, ...state }) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}
