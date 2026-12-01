import { BALANCE } from '../game/balance.js';
import { shardsFor, TALENTS, talentCost, talentLevel } from '../game/prestige.js';
import { REALMS } from '../game/realms.js';

/** Ce que le niveau d'un talent vaut : sa valeur cumulée, ou le niveau pour la bourse. */
const describe = (talent, level) => talent.effect(level * talent.step);

export default function Prestige({ legacy, recruited, realm, onRealm, onSeal, onBuy }) {
  const gain = shardsFor(recruited);

  return (
    <>
      <p className="summary">
        Éclats d'âme : <strong>{legacy.shards}</strong> · Donjons scellés :{' '}
        <strong>{legacy.seals}</strong>
      </p>

      <div className="seal">
        <p>
          Scellez le donjon pour recommencer la descente et recueillir des éclats d'âme. Plus votre
          guilde compte de héros différents, plus il y en a.
        </p>
        <p className="seal__gain">
          {gain
            ? `Avec ${recruited} héros : ${gain} éclats. À ${recruited + 1} héros : ${shardsFor(recruited + 1)}.`
            : `Il faut ${BALANCE.sealHeroes} héros différents (vous en avez ${recruited}).`}
        </p>
        <button type="button" className="btn btn--primary" disabled={!gain} onClick={onSeal}>
          Sceller le donjon
        </button>
      </div>

      <section className="group">
        <h3>Royaumes</h3>
        <ul className="realms">
          {REALMS.map((item) => {
            const open = legacy.seals >= item.seals;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={item === realm ? 'realm realm--on' : 'realm'}
                  aria-pressed={item === realm}
                  disabled={!open}
                  onClick={() => onRealm(item.id)}
                >
                  <span>{open ? item.name : '???'}</span>
                  <span>
                    {open
                      ? item.description
                      : `Scellez le donjon ${item.seals} fois pour le découvrir.`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="group">
        <h3>Talents</h3>
        <ul className="achievements">
          {TALENTS.map((talent) => {
            const level = talentLevel(legacy, talent.id);
            const cost = talentCost(talent, level);
            return (
              <li
                key={talent.id}
                className={cost === null ? 'achievement achievement--done' : 'achievement'}
              >
                <h4>{talent.name}</h4>
                <p>
                  Niveau {level} / {talent.max}
                  {level > 0 && (
                    <>
                      <br />
                      Actuel : {describe(talent, level)}
                    </>
                  )}
                  {cost !== null && (
                    <>
                      <br />
                      Suivant : {describe(talent, level + 1)}
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={cost === null || legacy.shards < cost}
                  onClick={() => onBuy(talent.id)}
                  aria-label={
                    cost === null
                      ? `${talent.name} : niveau maximal`
                      : `${talent.name} : apprendre pour ${cost} éclats`
                  }
                >
                  {cost === null ? 'Maximum' : `Apprendre (${cost} éclat${cost > 1 ? 's' : ''})`}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
