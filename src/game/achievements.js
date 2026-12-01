// Les identifiants sont enregistrés dans la sauvegarde : ne pas les renommer.
import { totalDefeats } from './prestige.js';

const recruited = (state) => state.counts.filter((count) => count > 0).length;
const mostCopies = (state) => Math.max(...state.counts);
const totalCopies = (state) => state.counts.reduce((sum, count) => sum + count, 0);
// Les boss vaincus se cumulent d'une descente à l'autre.
const defeated = totalDefeats;

/** Une série : même mesure, plusieurs objectifs. */
function series(prefix, category, value, steps) {
  return steps.map(([goal, name, description]) => ({
    id: `${prefix}-${goal}`,
    category,
    name,
    description,
    goal,
    value,
  }));
}

export const ACHIEVEMENTS = [
  ...series('heros', 'La guilde', recruited, [
    [1, 'Premier contrat', 'Recruter un héros.'],
    [10, 'Petite compagnie', 'Recruter 10 héros différents.'],
    [20, 'Guilde reconnue', 'Recruter 20 héros différents.'],
    [30, 'Armée de métier', 'Recruter 30 héros différents.'],
    [40, 'Au grand complet', 'Recruter les 40 héros.'],
  ]),
  ...series('copies', 'La guilde', mostCopies, [
    [25, 'Esprit de famille', "Avoir 25 exemplaires d'un même héros."],
    [100, 'Clonage artisanal', "Avoir 100 exemplaires d'un même héros."],
    [200, 'Ils sont partout', "Avoir 200 exemplaires d'un même héros."],
  ]),
  ...series('effectif', 'La guilde', totalCopies, [
    [100, 'La cantine déborde', 'Réunir 100 exemplaires, tous héros confondus.'],
    [500, 'Problème de logement', 'Réunir 500 exemplaires.'],
    [1000, 'Une ville entière', 'Réunir 1 000 exemplaires.'],
    [2500, 'Recensement impossible', 'Réunir 2 500 exemplaires.'],
  ]),
  ...series('boss', 'Le donjon', defeated, [
    [1, 'Premier sang', 'Vaincre un boss.'],
    [10, 'Gardien à terre', 'Vaincre le premier gardien.'],
    [50, 'Habitué des lieux', 'Vaincre 50 boss.'],
    [100, 'Centenaire', 'Vaincre 100 boss.'],
    [250, 'Spéléologue', 'Vaincre 250 boss.'],
    [500, 'Le fond du fond', 'Vaincre 500 boss.'],
  ]),
  ...series('clics', 'Le donjon', (state) => state.stats.clicks, [
    [100, 'Échauffement', 'Frapper 100 fois.'],
    [1000, 'Crampe au doigt', 'Frapper 1 000 fois.'],
    [10000, 'Souris en deuil', 'Frapper 10 000 fois.'],
  ]),
  ...series('or', 'Le butin', (state) => state.stats.gold, [
    [1e3, 'Argent de poche', "Gagner 1 000 pièces d'or au total."],
    [1e6, 'Millionnaire', "Gagner un million de pièces d'or."],
    [1e9, 'Coffre trop petit', "Gagner un milliard de pièces d'or."],
    [1e15, 'Jalousie draconique', "Gagner 1 trillion de pièces d'or."],
    [1e21, 'Inflation galopante', "Gagner 1 quintillion de pièces d'or."],
    [1e27, "L'or ne veut plus rien dire", "Gagner 1 septillion de pièces d'or."],
  ]),
  ...series('expeditions', 'Les expéditions', (state) => state.stats.expeditions, [
    [1, 'Bon voyage', 'Terminer une expédition.'],
    [10, 'Agence de voyages', 'Terminer 10 expéditions.'],
    [50, 'Globe-trotteurs', 'Terminer 50 expéditions.'],
  ]),
  ...series('reliques', 'Les expéditions', (state) => state.relics, [
    [1, 'Vieillerie précieuse', 'Rapporter une relique.'],
    [25, 'Collectionneur', 'Posséder 25 reliques.'],
    [100, 'Musée complet', 'Posséder 100 reliques.'],
  ]),
  ...series('sceaux', 'Le prestige', (state) => state.legacy.seals, [
    [1, 'On remet ça', 'Sceller le donjon.'],
    [5, 'Habitude tenace', 'Sceller le donjon 5 fois.'],
    [10, 'Gardien des sceaux', 'Sceller le donjon 10 fois.'],
  ]),
];

const IDS = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));

export function isAchievement(id) {
  return IDS.has(id);
}

/** Ajoute les succès nouvellement atteints ; ils restent acquis ensuite. */
export function unlockAchievements(state) {
  const owned = new Set(state.achievements);
  const unlocked = ACHIEVEMENTS.filter(
    (achievement) => !owned.has(achievement.id) && achievement.value(state) >= achievement.goal,
  );
  if (!unlocked.length) return state;
  return {
    ...state,
    achievements: [...state.achievements, ...unlocked.map((achievement) => achievement.id)],
  };
}
