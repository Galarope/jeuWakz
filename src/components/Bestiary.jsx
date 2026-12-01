import { BOSSES } from '../game/bosses.js';
import { CHARACTERS } from '../game/characters.js';
import { bossDefeats, bossSeen, heroKnown } from '../game/prestige.js';

const ART = `${import.meta.env.BASE_URL}art`;

export function BossPortrait({ boss, hidden = false }) {
  // Réduit pour tenir dans le cadre, sans dépasser ×2.
  const scale = Math.min(2, 112 / boss.height, 150 / boss.width);
  return (
    <span className="specimen">
      <span
        className={hidden ? 'sprite sprite--unknown' : 'sprite'}
        style={{
          width: boss.width,
          height: boss.height,
          backgroundImage: `url(${ART}/bosses/${boss.sprite}.png)`,
          scale,
          animationDuration: `${boss.frames * 0.13}s`,
          animationTimingFunction: `steps(${boss.frames})`,
          '--strip': `${boss.width * boss.frames}px`,
        }}
      />
    </span>
  );
}

function Entry({ known, name, detail, onOpen, children }) {
  return (
    <li>
      <button
        type="button"
        className={known ? 'entry' : 'entry entry--unknown'}
        disabled={!known}
        onClick={onOpen}
      >
        {children}
        <span className="entry__name">{known ? name : '???'}</span>
        <span className="entry__detail">{detail}</span>
      </button>
    </li>
  );
}

export default function Bestiary({ state, onOpenHero, onOpenBoss }) {
  const { counts } = state;
  const heroes = CHARACTERS.filter((_, index) => heroKnown(index, state)).length;
  const bosses = BOSSES.filter((_, index) => bossSeen(index, state)).length;

  return (
    <>
      <section className="group">
        <h3>
          Héros · {heroes} / {CHARACTERS.length}
        </h3>
        <ul className="bestiary">
          {CHARACTERS.map((character, index) => {
            const known = heroKnown(index, state);
            let detail = known ? 'Pas dans la guilde' : 'Pas encore recruté';
            if (counts[index] > 0) detail = `×${counts[index]}`;
            return (
              <Entry
                key={character.sprite}
                known={known}
                name={character.name}
                detail={detail}
                onOpen={() => onOpenHero(index)}
              >
                <img src={`${ART}/heroes/${character.sprite}.png`} alt="" width="96" height="96" />
              </Entry>
            );
          })}
        </ul>
      </section>

      <section className="group">
        <h3>
          Boss · {bosses} / {BOSSES.length}
        </h3>
        <ul className="bestiary">
          {BOSSES.map((boss, index) => {
            const known = bossSeen(index, state);
            return (
              <Entry
                key={boss.sprite}
                known={known}
                name={boss.name}
                detail={known ? `Vaincu ×${bossDefeats(index, state)}` : `Étage ${index + 1}`}
                onOpen={() => onOpenBoss(index)}
              >
                <BossPortrait boss={boss} hidden={!known} />
              </Entry>
            );
          })}
        </ul>
      </section>
    </>
  );
}
