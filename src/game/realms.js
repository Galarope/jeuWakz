// Les royaumes : un décor et une musique par palier de prestige. Les couleurs sont dans
// styles.css (`:root[data-realm='…']`).
//
// music : root = note de base en Hz ; scale = demi-tons autorisés ; beat = secondes par temps ;
// density = chance de jouer une note à chaque temps ; wave = timbre ; noise = bruit de fond.
// particles : color = « r g b » ; speed en pixels par seconde (négatif = monte).
export const REALMS = [
  {
    id: 'catacombes',
    name: 'Les Catacombes',
    seals: 0,
    description: 'Pierre froide, torches fumantes et gouttes qui tombent.',
    music: { root: 110, scale: [0, 2, 3, 7, 8], beat: 0.9, density: 0.4, wave: 'triangle', noise: 'drops' },
    particles: { color: '246 170 90', count: 40, size: 3, speed: -14, sway: 10 },
  },
  {
    id: 'givre',
    name: 'Les Cavernes de givre',
    seals: 1,
    description: 'La neige tombe sous terre. Personne ne sait comment.',
    music: { root: 146.8, scale: [0, 2, 4, 7, 11], beat: 1.1, density: 0.45, wave: 'sine', noise: 'wind' },
    particles: { color: '215 240 255', count: 90, size: 3, speed: 28, sway: 22 },
  },
  {
    id: 'forge',
    name: 'La Forge des cendres',
    seals: 2,
    description: "Les enclumes des anciens sonnent encore. Il fait un peu chaud.",
    music: { root: 98, scale: [0, 1, 5, 7, 8], beat: 0.6, density: 0.4, wave: 'sawtooth', noise: 'crackle' },
    particles: { color: '255 110 50', count: 70, size: 3, speed: -45, sway: 14 },
  },
  {
    id: 'mycelie',
    name: 'La Mycélie',
    seals: 3,
    description: 'Une forêt de champignons qui respirent. Évitez de leur répondre.',
    music: { root: 130.8, scale: [0, 2, 3, 5, 7, 9], beat: 0.75, density: 0.55, wave: 'sine', noise: 'drops' },
    particles: { color: '150 255 170', count: 55, size: 4, speed: -9, sway: 30 },
  },
  {
    id: 'abime',
    name: "L'Abîme étoilé",
    seals: 4,
    description: 'Si bas que le ciel recommence en dessous.',
    music: { root: 87.3, scale: [0, 4, 6, 7, 11], beat: 1.4, density: 0.6, wave: 'sine', noise: 'wind' },
    particles: { color: '200 180 255', count: 110, size: 2, speed: 4, sway: 3, twinkle: true },
  },
  {
    id: 'sanctuaire',
    name: 'Le Sanctuaire doré',
    seals: 5,
    description: 'Le trésor que le donjon gardait depuis le début.',
    music: { root: 164.8, scale: [0, 2, 4, 7, 9], beat: 0.7, density: 0.6, wave: 'triangle', noise: null },
    particles: { color: '255 220 120', count: 60, size: 3, speed: 12, sway: 16, twinkle: true },
  },
];

export const unlockedRealms = (seals) => REALMS.filter((realm) => seals >= realm.seals);

/** Le royaume choisi s'il est débloqué, sinon le plus profond atteint. */
export function currentRealm(seals, choice) {
  const unlocked = unlockedRealms(seals);
  return unlocked.find((realm) => realm.id === choice) ?? unlocked.at(-1);
}
