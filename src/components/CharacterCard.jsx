import { memo } from 'react';
import { formatNumber } from '../game/logic.js';

const ART = `${import.meta.env.BASE_URL}art`;

function CharacterCard(props) {
  const { index, character, count, price, production, gain, milestone } = props;
  const { affordable, progress, away, onBuy } = props;
  const classes = ['card', affordable && 'card--ready', count > 0 && 'card--owned']
    .filter(Boolean)
    .join(' ');

  return (
    <li className={classes}>
      <div className="card__portrait">
        <span className="card__number">{String(index + 1).padStart(2, '0')}</span>
        {count > 0 && <span className="card__count">×{count}</span>}
        {away && <span className="card__away">En expédition</span>}
        <img src={`${ART}/heroes/${character.sprite}.png`} alt="" width="96" height="96" />
      </div>

      <h3 className="card__name">{character.name}</h3>

      <p className="card__palier">
        {milestone ? `Production ×2 à ${milestone} exemplaires` : 'Tous les paliers atteints'}
      </p>

      <dl className="card__bonus">
        <div>
          <dt>dégâts/s</dt>
          <dd>{formatNumber(production)}</dd>
        </div>
        <div>
          <dt>prochain achat</dt>
          <dd>+{formatNumber(gain)}</dd>
        </div>
      </dl>

      <button
        type="button"
        className="card__buy"
        disabled={!affordable}
        onClick={() => onBuy(index)}
        style={{ '--progress': `${progress}%` }}
        aria-label={`Recruter ${character.name} pour ${formatNumber(price)} pièces d'or`}
      >
        <img src={`${ART}/ui/gold.png`} alt="" width="24" height="24" />
        {formatNumber(price).replace('.00', '')}
      </button>
    </li>
  );
}

// L'or change à chaque image : on ne redessine que les cartes dont l'affichage change.
export default memo(CharacterCard);
