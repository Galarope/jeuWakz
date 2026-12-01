// width/height : taille d'une image de la bande d'animation ; scale : agrandissement entier.
export const BOSSES = [
  { name: 'Squelette Grinçant', sprite: 'skeleton', width: 44, height: 52, frames: 8, scale: 5 },
  { name: 'Crâne Ardent', sprite: 'fire-skull', width: 96, height: 112, frames: 8, scale: 2 },
  { name: 'Molosse des Cendres', sprite: 'hell-hound', width: 64, height: 32, frames: 6, scale: 4 },
  { name: 'Diablotin des Abysses', sprite: 'hell-beast', width: 55, height: 67, frames: 6, scale: 4 },
  { name: 'Goule Embrasée', sprite: 'burning-ghoul', width: 57, height: 60, frames: 8, scale: 4 },
  { name: 'Spectre Encapuchonné', sprite: 'ghost', width: 64, height: 80, frames: 7, scale: 3 },
  { name: 'Matou Infernal', sprite: 'hell-gato', width: 96, height: 53, frames: 4, scale: 3 },
  { name: 'Destrier Cauchemar', sprite: 'nightmare', width: 128, height: 96, frames: 4, scale: 2 },
  { name: 'Archange Déchu', sprite: 'angel', width: 122, height: 117, frames: 8, scale: 2 },
  { name: "Mal'Zeroth, Roi Démon", sprite: 'demon', width: 160, height: 144, frames: 6, scale: 2 },
];

/** Les boss reviennent en boucle, avec un rang de plus à chaque tour. */
export function bossForLevel(level) {
  const boss = BOSSES[(level - 1) % BOSSES.length];
  const rank = Math.floor((level - 1) / BOSSES.length) + 1;
  return { ...boss, name: rank > 1 ? `${boss.name} · rang ${rank}` : boss.name };
}
