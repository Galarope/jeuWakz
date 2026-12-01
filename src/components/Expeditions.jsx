import { useState } from 'react';
import { BALANCE } from '../game/balance.js';
import { CHARACTERS } from '../game/characters.js';
import { bestTeam, EXPEDITIONS, expeditionGold, findExpedition } from '../game/expeditions.js';
import { formatDuration, formatNumber } from '../game/logic.js';

const ART = `${import.meta.env.BASE_URL}art`;

function Portraits({ team }) {
  return (
    <span className="portraits">
      {team.map((index) => (
        <img
          key={index}
          src={`${ART}/heroes/${CHARACTERS[index].sprite}.png`}
          alt={CHARACTERS[index].name}
          title={CHARACTERS[index].name}
          width="48"
          height="48"
        />
      ))}
    </span>
  );
}

function Reward({ gold, relics }) {
  return (
    <p className="reward">
      <img src={`${ART}/ui/gold.png`} alt="Or" width="24" height="24" />
      {formatNumber(gold).replace('.00', '')}
      {relics > 0 && (
        <strong>
          +{relics} relique{relics > 1 && 's'}
        </strong>
      )}
    </p>
  );
}

function ActiveExpedition({ entry, now, onClaim, onRecall }) {
  const [confirming, setConfirming] = useState(false);
  const expedition = findExpedition(entry.type);
  const remaining = (entry.endsAt - now) / 1000;
  const done = remaining <= 0;
  // La durée dépend des talents au départ ; les anciennes équipes n'en ont pas d'enregistrée.
  const progress = Math.min(100, 100 - (remaining / (entry.duration ?? expedition.duration)) * 100);

  return (
    <li className={done ? 'quest quest--done' : 'quest'}>
      <div className="quest__info">
        <h3>{expedition.name}</h3>
        <Portraits team={entry.team} />
        <Reward gold={entry.gold} relics={expedition.relics} />
      </div>
      <progress max="100" value={progress} aria-label={`Avancement : ${expedition.name}`} />
      <div className="quest__actions">
        <span>{done ? "L'équipe est rentrée !" : `Retour dans ${formatDuration(remaining)}`}</span>
        {done ? (
          <button type="button" className="btn btn--primary" onClick={() => onClaim(entry.id)}>
            Récupérer
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => (confirming ? onRecall(entry.id) : setConfirming(true))}
            onBlur={() => setConfirming(false)}
          >
            {confirming ? 'Abandonner le butin ?' : 'Rappeler'}
          </button>
        )}
      </div>
    </li>
  );
}

export default function Expeditions(props) {
  const { counts, expeditions, relics, now, dps, slots, alerts, onPrepare, onClaim, onRecall } = props;
  const { durationFactor } = props;

  if (slots === 0 && expeditions.length === 0) {
    return (
      <p className="empty">
        Recrutez {BALANCE.expeditionSlots[0]} héros différents pour ouvrir les expéditions.
      </p>
    );
  }

  const nextSlot = BALANCE.expeditionSlots[slots];
  const relicPercent = (relics * BALANCE.relicBonus * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const free = slots - expeditions.length;

  return (
    <>
      <p className="expeditions__summary">
        Équipes parties : <strong>{expeditions.length}</strong> / {slots}
        {nextSlot && ` · une de plus à ${nextSlot} héros`}
        <br />
        Reliques : <strong>{relics}</strong> / {BALANCE.relicMax} (+
        {relicPercent} % de dégâts)
      </p>

      {alerts.supported && (
        <div className="alerts">
          <button
            type="button"
            className="btn"
            aria-pressed={alerts.enabled}
            disabled={alerts.blocked}
            onClick={alerts.toggle}
          >
            Notifications : {alerts.enabled ? 'oui' : 'non'}
          </button>
          {alerts.blocked && <span>Bloquées dans les réglages du navigateur.</span>}
        </div>
      )}

      {expeditions.length > 0 && (
        <ul className="quests">
          {expeditions.map((entry) => (
            <ActiveExpedition
              key={entry.id}
              entry={entry}
              now={now}
              onClaim={onClaim}
              onRecall={onRecall}
            />
          ))}
        </ul>
      )}

      <ul className="missions">
        {EXPEDITIONS.map((expedition) => {
          const team = bestTeam(expedition.teamSize, counts, expeditions);
          const enough = team.length === expedition.teamSize;
          let label = 'Préparer';
          if (free <= 0) label = 'Aucune équipe libre';
          else if (!enough) label = 'Pas assez de héros';
          return (
            <li key={expedition.id} className="mission">
              <h3>{expedition.name}</h3>
              <p className="mission__text">{expedition.description}</p>
              <p>
                {formatDuration(expedition.duration * durationFactor)} · {expedition.teamSize} héros
              </p>
              <Reward
                gold={enough ? expeditionGold(expedition, team, counts, dps) : 0}
                relics={expedition.relics}
              />
              <button
                type="button"
                className="btn btn--primary"
                disabled={!enough || free <= 0}
                onClick={() => onPrepare(expedition.id)}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
