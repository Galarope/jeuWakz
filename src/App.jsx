import { useCallback, useEffect, useRef, useState } from 'react';
import Boss from './components/Boss.jsx';
import CharacterCard from './components/CharacterCard.jsx';
import Expeditions from './components/Expeditions.jsx';
import HowToPlay from './components/HowToPlay.jsx';
import Modal from './components/Modal.jsx';
import SoundControl from './components/SoundControl.jsx';
import TeamPicker from './components/TeamPicker.jsx';
import { CHARACTERS } from './game/characters.js';
import { busyHeroes, expeditionSlots } from './game/expeditions.js';
import {
  bossMaxHp,
  formatDuration,
  formatNumber,
  getStats,
  heroDps,
  heroPrice,
  nextMilestone,
} from './game/logic.js';
import { useGame } from './game/useGame.js';
import { useSound } from './game/useSound.js';

export default function App() {
  const game = useGame();
  const { state, click, buy, reset, dismissReport } = game;
  const { soundRef, volume, muted, play, changeVolume, toggleMute } = useSound();
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('guild');
  const countsRef = useRef(state.counts);

  useEffect(() => {
    countsRef.current = state.counts;
  }, [state.counts]);

  function handleClick() {
    click();
    play();
  }

  // Le bouton n'est actif que si l'achat est possible, donc un clic vaut achat.
  const handleBuy = useCallback(
    (index) => {
      const { firstBuyMessage, name } = CHARACTERS[index];
      if (firstBuyMessage && countsRef.current[index] === 0) {
        setModal({ type: 'unlock', title: name, message: firstBuyMessage });
      }
      buy(index);
    },
    [buy],
  );

  const close = () => setModal(null);
  const closeButton = (label, onClick = close) => (
    <button type="button" className="btn btn--primary" onClick={onClick}>
      {label}
    </button>
  );

  const { dps, clickDamage, multiplier } = getStats(state);
  const recruited = state.counts.filter((count) => count > 0).length;
  const gold = formatNumber(Math.floor(state.score)).replace('.00', '');
  const away = state.report;
  const busy = busyHeroes(state.expeditions);
  const ready = state.expeditions.filter((entry) => entry.endsAt <= state.time).length;

  const tabButton = (id, label, badge = 0) => (
    <button
      type="button"
      className={tab === id ? 'tab tab--active' : 'tab'}
      aria-pressed={tab === id}
      onClick={() => setTab(id)}
    >
      {label}
      {badge > 0 && <span className="tab__badge">{badge}</span>}
    </button>
  );

  return (
    <>
      <header className="topbar">
        <h1>
          <img src={`${import.meta.env.BASE_URL}art/ui/sword.png`} alt="" width="48" height="48" />
          Donjon <em>Clicker</em>
        </h1>
        <nav>
          <button type="button" className="btn" onClick={() => setModal({ type: 'rules' })}>
            Comment jouer
          </button>
          <SoundControl
            volume={volume}
            muted={muted}
            onVolumeChange={changeVolume}
            onToggleMute={toggleMute}
          />
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => setModal({ type: 'reset' })}
          >
            Réinitialiser
          </button>
        </nav>
      </header>

      <main className="layout">
        <section className="hero panel" aria-label="Combat">
          <div className="purse">
            <img src={`${import.meta.env.BASE_URL}art/ui/gold.png`} alt="" width="48" height="48" />
            <p>
              <strong>{gold}</strong>
              <span>pièces d'or</span>
            </p>
          </div>
          <Boss
            level={state.bossLevel}
            hp={state.bossHp}
            maxHp={bossMaxHp(state.bossLevel)}
            clickDamage={clickDamage}
            onClick={handleClick}
          />
          <dl className="stats">
            <div>
              <dt>dégâts par clic</dt>
              <dd>{formatNumber(clickDamage)}</dd>
            </div>
            <div>
              <dt>dégâts par seconde</dt>
              <dd>{formatNumber(dps)}</dd>
            </div>
            <div title="Gardiens vaincus et reliques">
              <dt>bonus de dégâts</dt>
              <dd>+{Math.round((multiplier - 1) * 100)} %</dd>
            </div>
          </dl>
          <p className="hint">Frappez le boss : chaque dégât vous rapporte de l'or.</p>
        </section>

        <section className="shop panel" aria-label="Guilde et expéditions">
          <div className="shop__head">
            <h2 className="tabs">
              {tabButton('guild', 'La guilde')}
              {tabButton('expeditions', 'Expéditions', ready)}
            </h2>
            <p>
              <strong>{recruited}</strong> / {CHARACTERS.length} héros
            </p>
          </div>

          {tab === 'expeditions' && (
            <Expeditions
              counts={state.counts}
              expeditions={state.expeditions}
              relics={state.relics}
              now={state.time}
              dps={dps}
              slots={expeditionSlots(state.counts)}
              onPrepare={(id) => setModal({ type: 'team', id })}
              onClaim={game.claimExpedition}
              onRecall={game.recallExpedition}
            />
          )}

          <ul className="grid" hidden={tab !== 'guild'}>
            {CHARACTERS.map((character, index) => {
              const count = state.counts[index];
              const price = heroPrice(index, count);
              const production = heroDps(index, count) * multiplier;
              return (
                <CharacterCard
                  key={character.sprite}
                  index={index}
                  character={character}
                  count={count}
                  price={price}
                  production={production}
                  gain={heroDps(index, count + 1) * multiplier - production}
                  milestone={nextMilestone(count)}
                  affordable={state.score >= price}
                  progress={Math.min(100, Math.floor((state.score / price) * 100))}
                  away={busy.has(index)}
                  onBuy={handleBuy}
                />
              );
            })}
          </ul>
        </section>
      </main>

      <audio
        ref={soundRef}
        src={`${import.meta.env.BASE_URL}impactPlank_medium_000.ogg`}
        preload="auto"
      />

      {!modal && away && (
        <Modal
          title="De retour au donjon !"
          onClose={dismissReport}
          actions={closeButton('Ramasser', dismissReport)}
        >
          <p>
            Pendant votre absence ({formatDuration(away.seconds)}), vos héros ont rapporté{' '}
            <strong>{formatNumber(away.gold)}</strong> pièces d'or.
          </p>
        </Modal>
      )}
      {modal?.type === 'team' && (
        <TeamPicker
          expeditionId={modal.id}
          counts={state.counts}
          expeditions={state.expeditions}
          dps={dps}
          onClose={close}
          onSend={(id, team) => {
            game.sendExpedition(id, team);
            close();
          }}
        />
      )}
      {modal?.type === 'rules' && (
        <Modal title="Comment jouer" onClose={close} actions={closeButton('Fermer')}>
          <HowToPlay />
        </Modal>
      )}
      {modal?.type === 'unlock' && (
        <Modal title={modal.title} onClose={close} actions={closeButton('OK')}>
          <p>{modal.message}</p>
        </Modal>
      )}
      {modal?.type === 'reset' && (
        <Modal
          title="Réinitialiser le jeu ?"
          onClose={close}
          actions={
            <>
              <button type="button" className="btn" onClick={close}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  reset();
                  close();
                }}
              >
                Tout effacer
              </button>
            </>
          }
        >
          <p>Votre or, vos héros, vos étages et vos reliques seront perdus.</p>
        </Modal>
      )}
    </>
  );
}
