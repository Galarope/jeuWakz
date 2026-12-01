import { isAchievement, unlockAchievements } from './achievements.js';
import { BALANCE } from './balance.js';
import { CHARACTERS } from './characters.js';
import {
  claimExpedition,
  isValidExpedition,
  recallExpedition,
  sendExpedition,
} from './expeditions.js';
import {
  awayRate,
  buyTalent,
  clickFactor,
  createLegacy,
  damageFactor,
  durationFactor,
  nextLegacy,
  priceFactor,
  restoreLegacy,
  shardsFor,
  startingGold,
  talentLevel,
} from './prestige.js';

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

/** `discount` : part du prix à payer, réduite par le talent « Marchandage ». */
export function heroPrice(index, count, discount = 1) {
  const base = BALANCE.heroCost * Math.pow(BALANCE.costStep, index);
  return Math.floor(base * Math.pow(BALANCE.priceGrowth, count) * discount);
}

/** Dégâts par seconde de `count` exemplaires d'un héros, paliers compris, hors bonus permanents. */
export function heroDps(index, count) {
  const reached = BALANCE.milestones.filter((m) => count >= m).length;
  return BALANCE.heroDps * Math.pow(BALANCE.dpsStep, index) * count * Math.pow(2, reached);
}

export function nextMilestone(count) {
  return BALANCE.milestones.find((m) => m > count) ?? null;
}

/**
 * Achat groupé. `mode` : 1, 10, 100, 'max' (tout ce que l'or permet) ou 'milestone' (jusqu'au
 * prochain palier). Les prix s'additionnent un à un : même total qu'en achetant à l'unité.
 */
export function buyPlan(index, count, score, mode, discount = 1) {
  if (mode === 'max') {
    let quantity = 0;
    let price = 0;
    let next = heroPrice(index, count, discount);
    while (price + next <= score) {
      price += next;
      quantity++;
      next = heroPrice(index, count + quantity, discount);
    }
    // Rien d'abordable : on affiche le prix d'un exemplaire.
    if (!quantity) return { quantity: 1, price: next, affordable: false };
    return { quantity, price, affordable: true };
  }

  const quantity = mode === 'milestone' ? (nextMilestone(count) ?? count + 1) - count : mode;
  let price = 0;
  for (let i = 0; i < quantity; i++) price += heroPrice(index, count + i, discount);
  return { quantity, price, affordable: score >= price };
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

export function getStats({ counts, bossLevel, relics = 0, achievements = [], legacy }) {
  const multiplier =
    damageFactor(legacy) *
    guardianMultiplier(bossLevel) *
    (1 + BALANCE.relicBonus * relics) *
    (1 + BALANCE.achievementBonus * achievements.length);
  const base = counts.reduce((sum, count, index) => sum + heroDps(index, count), 0);
  return {
    multiplier,
    dps: base * multiplier,
    clickDamage:
      (BALANCE.clickBase + BALANCE.clickShare * base) * multiplier * clickFactor(legacy),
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
    stats: { gold: 0, clicks: 0, playSeconds: 0, expeditions: 0 },
    achievements: [], // identifiants des succès obtenus
    legacy: createLegacy(), // ce qui survit au prestige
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

  const gold = dps * Math.min(seconds, BALANCE.awayCap) * awayRate(state.legacy);
  // Plusieurs absences sans fermer le message s'additionnent.
  const report = {
    seconds: seconds + (state.report?.seconds ?? 0),
    gold: gold + (state.report?.gold ?? 0),
  };
  return { ...next, score: next.score + gold, report };
}

function buy(state, index, mode = 1) {
  const discount = priceFactor(state.legacy);
  const plan = buyPlan(index, state.counts[index], state.score, mode, discount);
  if (!plan.affordable) return state;
  const counts = state.counts.slice();
  counts[index] += plan.quantity;
  return { ...state, score: state.score - plan.price, counts };
}

/**
 * Prestige : la descente repart de zéro (or, héros, étages, expéditions). Les reliques, les
 * succès, les statistiques et les talents restent.
 */
function seal(state, now) {
  const shards = shardsFor(state.counts.filter((count) => count > 0).length);
  if (!shards) return state;
  return {
    ...createNewGame(now),
    score: startingGold(talentLevel(state.legacy, 'bourse')),
    relics: state.relics,
    stats: state.stats,
    achievements: state.achievements,
    legacy: nextLegacy(state, shards),
  };
}

function apply(state, action) {
  switch (action.type) {
    case 'advance':
      return advance(state, action.now);
    case 'click':
      return dealDamage(state, getStats(state).clickDamage);
    case 'buy':
      return buy(state, action.index, action.mode);
    case 'sendExpedition':
      return sendExpedition(state, action, getStats(state).dps, durationFactor(state.legacy));
    case 'claimExpedition':
      return claimExpedition(state, action);
    case 'recallExpedition':
      return recallExpedition(state, action.id);
    case 'seal':
      return seal(state, action.now);
    case 'talent':
      return buyTalent(state, action.id);
    case 'dismissReport':
      return { ...state, report: null };
    case 'reset':
      return createNewGame(action.now);
    case 'load':
      return action.state;
    default:
      return state;
  }
}

/** Tient les compteurs à jour d'après ce que l'action a changé. */
function record(before, after, action) {
  if (after === before) return after;
  const gold = Math.max(0, after.score - before.score);
  const clicks = action.type === 'click' ? 1 : 0;
  const expeditions = action.type === 'claimExpedition' ? 1 : 0;
  // Seul le temps joué compte : les absences sont exclues.
  const elapsed = action.type === 'advance' ? (after.time - before.time) / 1000 : 0;
  const playSeconds = elapsed > 0 && elapsed <= BALANCE.awayAfter ? elapsed : 0;
  if (!gold && !clicks && !expeditions && !playSeconds) return after;

  const { stats } = after;
  return {
    ...after,
    stats: {
      gold: stats.gold + gold,
      clicks: stats.clicks + clicks,
      playSeconds: stats.playSeconds + playSeconds,
      expeditions: stats.expeditions + expeditions,
    },
  };
}

export function gameReducer(state, action) {
  // Une partie remplacée n'est pas un gain : rien à compter.
  if (action.type === 'load' || action.type === 'reset') return apply(state, action);
  // De même, la bourse de départ d'une nouvelle descente n'est pas de l'or gagné.
  if (action.type === 'seal') return unlockAchievements(apply(state, action));
  return unlockAchievements(record(state, apply(state, action), action));
}

const positive = (value, fallback = 0) => (Number.isFinite(value) && value > 0 ? value : fallback);

/** Reconstruit une partie complète à partir de données enregistrées, même anciennes. */
function restore(saved) {
  const fresh = createNewGame();
  const score = positive(saved.score);
  const bossLevel = Math.floor(positive(saved.bossLevel, 1));
  const expeditions = Array.isArray(saved.expeditions) ? saved.expeditions : [];
  const achievements = Array.isArray(saved.achievements) ? saved.achievements : [];
  return {
    ...fresh,
    score,
    counts: fresh.counts.map((_, index) => Math.floor(positive(saved.counts?.[index]))),
    bossLevel,
    bossHp: positive(saved.bossHp, bossMaxHp(bossLevel)),
    relics: Math.min(BALANCE.relicMax, positive(saved.relics)),
    expeditions: expeditions.filter(isValidExpedition),
    stats: {
      // Parties d'avant les statistiques : l'or en poche a forcément été gagné.
      gold: positive(saved.stats?.gold, score),
      clicks: positive(saved.stats?.clicks),
      playSeconds: positive(saved.stats?.playSeconds),
      expeditions: positive(saved.stats?.expeditions),
    },
    achievements: [...new Set(achievements.filter(isAchievement))],
    legacy: restoreLegacy(saved.legacy, CHARACTERS.length),
    time: positive(saved.time, fresh.time),
  };
}

// Nouvel équilibrage, nouvelle sauvegarde : les anciennes clés ne sont ni lues ni effacées.
export function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    return saved ? restore(saved) : createNewGame();
  } catch {
    return createNewGame();
  }
}

export function saveGame({ report, ...state }) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

// Le code exporté est la partie en JSON puis en base64 : un seul bloc, facile à copier.
export function exportSave({ report, ...state }) {
  return btoa(JSON.stringify({ game: SAVE_KEY, save: state }));
}

/** Renvoie la partie contenue dans un code exporté, ou `null` s'il est illisible. */
export function parseSave(code) {
  try {
    const data = JSON.parse(atob(code.replace(/\s/g, '')));
    if (data?.game !== SAVE_KEY || !Array.isArray(data.save?.counts)) return null;
    return restore(data.save);
  } catch {
    return null;
  }
}
