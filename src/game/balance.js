// Tous les réglages de l'équilibrage. Cible : environ 51 h de jeu ouvert (joueur régulier) pour recruter le dernier héros.
export const BALANCE = {
  // Héros : le héros n°i coûte heroCost × costStep^i et inflige heroDps × dpsStep^i par seconde.
  heroCost: 15,
  costStep: 6,
  heroDps: 0.2,
  dpsStep: 4.951,
  priceGrowth: 1.15, // prix × 1,15 à chaque exemplaire
  milestones: [10, 25, 50, 75, 100, 150, 200, 250, 300], // production du héros × 2

  // Clic : 1 + une part des dégâts par seconde, pour que les héros restent l'essentiel.
  clickBase: 1,
  clickShare: 0.1,
  maxClicksPerSecond: 8, // au-delà, les clics sont ignorés (auto-clickers)

  // Boss
  bossHp: 50,
  bossGrowth: 1.12,
  bounty: 0.1, // prime en or, en part des PV du boss
  guardianEvery: 10,
  guardianHp: 3,
  guardianBounty: 1,
  guardianBonus: 0.03, // dégâts permanents en plus par gardien vaincu

  // Reliques : rapportées par les longues expéditions
  relicBonus: 0.005, // dégâts permanents en plus par relique
  relicMax: 100,

  achievementBonus: 0.005, // dégâts permanents en plus par succès

  // Prestige : éclats = (héros recrutés - shardOffset)² / shardDivisor
  sealHeroes: 20, // héros recrutés nécessaires pour sceller le donjon
  shardOffset: 15,
  shardDivisor: 5,
  purseGold: 1000, // talent « Bourse de départ » : or au niveau 1...
  purseStep: 20, // ... multiplié par ce nombre à chaque niveau suivant

  // Expéditions
  expeditionSlots: [3, 12, 24], // héros recrutés nécessaires pour la 1re, 2e et 3e équipe
  teamBonusPerCopy: 0.01, // or en plus par exemplaire (moyenne de l'équipe)
  teamBonusMax: 0.5,

  // Absence (jeu fermé ou onglet en arrière-plan)
  awayAfter: 60, // secondes sans mise à jour
  awayRate: 0.25,
  awayCap: 8 * 3600,
};
