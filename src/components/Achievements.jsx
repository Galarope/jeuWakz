import { ACHIEVEMENTS } from '../game/achievements.js';
import { BALANCE } from '../game/balance.js';

const CATEGORIES = [...new Set(ACHIEVEMENTS.map((achievement) => achievement.category))];

export default function Achievements({ state }) {
  const owned = new Set(state.achievements);
  const percent = (ratio) =>
    (ratio * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 });

  return (
    <>
      <p className="summary">
        Succès obtenus : <strong>{owned.size}</strong> / {ACHIEVEMENTS.length} (+
        {percent(owned.size * BALANCE.achievementBonus)} % de dégâts)
        <br />
        Chaque succès donne +{percent(BALANCE.achievementBonus)} % de dégâts permanents.
      </p>

      {CATEGORIES.map((category) => (
        <section key={category} className="group">
          <h3>{category}</h3>
          <ul className="achievements">
            {ACHIEVEMENTS.filter((achievement) => achievement.category === category).map(
              (achievement) => {
                const done = owned.has(achievement.id);
                const progress = done
                  ? 1
                  : Math.min(1, achievement.value(state) / achievement.goal);
                return (
                  <li
                    key={achievement.id}
                    className={done ? 'achievement achievement--done' : 'achievement'}
                  >
                    <h4>
                      {done && <span aria-label="Obtenu">★ </span>}
                      {achievement.name}
                    </h4>
                    <p>{achievement.description}</p>
                    <progress
                      max="1"
                      value={progress}
                      aria-label={`Avancement : ${achievement.name}`}
                    />
                  </li>
                );
              },
            )}
          </ul>
        </section>
      ))}
    </>
  );
}
