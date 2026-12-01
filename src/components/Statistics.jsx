import { ACHIEVEMENTS } from '../game/achievements.js';
import { CHARACTERS } from '../game/characters.js';
import { formatDuration, formatNumber } from '../game/logic.js';
import { totalDefeats } from '../game/prestige.js';
import { Facts } from './Sheets.jsx';

const whole = (number) => Math.floor(number).toLocaleString('fr-FR');

export default function Statistics({ state }) {
  const { stats, counts, relics, achievements, legacy } = state;
  return (
    <>
      <Facts
        items={[
          ['Or gagné au total', formatNumber(Math.floor(stats.gold)).replace('.00', '')],
          ['Clics sur les boss', whole(stats.clicks)],
          ['Boss vaincus', whole(totalDefeats(state))],
          ['Donjons scellés', whole(legacy.seals)],
          ["Éclats d'âme gagnés", whole(legacy.earned)],
          ['Héros différents', `${counts.filter((count) => count > 0).length} / ${CHARACTERS.length}`],
          ['Exemplaires recrutés', whole(counts.reduce((sum, count) => sum + count, 0))],
          ['Expéditions terminées', whole(stats.expeditions)],
          ['Reliques', whole(relics)],
          ['Succès', `${achievements.length} / ${ACHIEVEMENTS.length}`],
          ['Temps de jeu', formatDuration(Math.floor(stats.playSeconds))],
        ]}
      />
      <p className="note">
        Le temps de jeu ne compte que le jeu ouvert à l'écran. Pour une partie commencée avant
        l'ajout des statistiques, les compteurs démarrent à cette mise à jour.
      </p>
    </>
  );
}
