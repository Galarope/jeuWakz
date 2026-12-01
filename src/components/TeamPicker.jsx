import { useState } from 'react';
import { CHARACTERS } from '../game/characters.js';
import {
  bestTeam,
  busyHeroes,
  expeditionGold,
  findExpedition,
  teamBonus,
} from '../game/expeditions.js';
import { formatDuration, formatNumber } from '../game/logic.js';
import Modal from './Modal.jsx';

const ART = `${import.meta.env.BASE_URL}art`;

export default function TeamPicker(props) {
  const { expeditionId, counts, expeditions, dps, durationFactor, onSend, onClose } = props;
  const expedition = findExpedition(expeditionId);
  // La meilleure équipe est proposée d'office : il suffit de valider.
  const [team, setTeam] = useState(() => bestTeam(expedition.teamSize, counts, expeditions));
  const busy = busyHeroes(expeditions);
  const complete = team.length === expedition.teamSize;

  function toggle(index) {
    setTeam((current) => {
      if (current.includes(index)) return current.filter((i) => i !== index);
      return current.length < expedition.teamSize ? [...current, index] : current;
    });
  }

  return (
    <Modal
      title={expedition.name}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!complete}
            onClick={() => onSend(expedition.id, team)}
          >
            Partir ({formatDuration(expedition.duration * durationFactor)})
          </button>
        </>
      }
    >
      <p>
        Héros choisis : <strong>{team.length}</strong> / {expedition.teamSize}. Ils continuent de
        produire pendant leur voyage. Pour changer, retirez-en un puis choisissez-en un autre.
      </p>
      <p className="picker__reward">
        Butin en or : {formatNumber(complete ? expeditionGold(expedition, team, counts, dps) : 0)} (bonus
        d'équipe +{Math.round(teamBonus(team, counts) * 100)} %)
        {expedition.relics > 0 && ` et ${expedition.relics} relique${expedition.relics > 1 ? 's' : ''}`}
      </p>
      <ul className="picker">
        {CHARACTERS.map((character, index) =>
          counts[index] > 0 && !busy.has(index) ? (
            <li key={character.sprite}>
              <button
                type="button"
                className={team.includes(index) ? 'picker__hero picker__hero--on' : 'picker__hero'}
                aria-pressed={team.includes(index)}
                onClick={() => toggle(index)}
              >
                <img src={`${ART}/heroes/${character.sprite}.png`} alt="" width="48" height="48" />
                <span>{character.name}</span>
                <span className="picker__count">×{counts[index]}</span>
              </button>
            </li>
          ) : null,
        )}
      </ul>
    </Modal>
  );
}
