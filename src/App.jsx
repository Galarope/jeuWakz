import { useCallback, useEffect, useRef, useState } from 'react';
import Achievements from './components/Achievements.jsx';
import Banter from './components/Banter.jsx';
import Bestiary from './components/Bestiary.jsx';
import Boss from './components/Boss.jsx';
import CharacterCard from './components/CharacterCard.jsx';
import Expeditions from './components/Expeditions.jsx';
import HowToPlay from './components/HowToPlay.jsx';
import Modal from './components/Modal.jsx';
import Particles from './components/Particles.jsx';
import Prestige from './components/Prestige.jsx';
import SaveManager from './components/SaveManager.jsx';
import { BossSheet, HeroSheet } from './components/Sheets.jsx';
import SoundMenu from './components/SoundMenu.jsx';
import Statistics from './components/Statistics.jsx';
import TeamPicker from './components/TeamPicker.jsx';
import { ACHIEVEMENTS } from './game/achievements.js';
import { CHARACTERS } from './game/characters.js';
import { busyHeroes, expeditionSlots } from './game/expeditions.js';
import {
  bossMaxHp,
  buyPlan,
  formatDuration,
  formatNumber,
  getStats,
  heroDps,
  isGuardian,
  nextMilestone,
} from './game/logic.js';
import { durationFactor, heroKnown, priceFactor, shardsFor } from './game/prestige.js';
import { currentRealm, REALMS } from './game/realms.js';
import { useExpeditionAlerts } from './game/useExpeditionAlerts.js';
import { useGame } from './game/useGame.js';
import { useMusic } from './game/useMusic.js';
import { useSound } from './game/useSound.js';

const BUY_MODES = [
  [1, '×1'],
  [10, '×10'],
  [100, '×100'],
  ['max', 'Max'],
  ['milestone', 'Palier'],
];

function loadBuyMode() {
  const saved = localStorage.getItem('buyMode');
  return BUY_MODES.find(([mode]) => String(mode) === saved)?.[0] ?? 1;
}

/** Annonce les succès au moment où ils sont obtenus. */
function useAchievementToast(achievements) {
  const [toast, setToast] = useState(null);
  const known = useRef(achievements);
  const silent = useRef(false);

  useEffect(() => {
    // Après un import, les succès de la partie reprise ne sont pas nouveaux.
    const before = new Set(silent.current ? achievements : known.current);
    silent.current = false;
    known.current = achievements;
    const fresh = achievements.filter((id) => !before.has(id));
    if (!fresh.length) return;
    const { name } = ACHIEVEMENTS.find((achievement) => achievement.id === fresh[0]);
    setToast({
      key: achievements.length,
      text: fresh.length > 1 ? `${fresh.length} succès débloqués !` : `Succès : ${name}`,
    });
  }, [achievements]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const skipNext = useCallback(() => {
    silent.current = true;
    setToast(null);
  }, []);

  return { toast, skipNext };
}

/** Petites fanfares aux grands moments ; elles suivent le réglage « Son ». */
function useJingles(jingle, bossLevel, toast) {
  const guardians = Math.floor((bossLevel - 1) / 10);
  const previous = useRef(guardians);
  const last = useRef(0);

  useEffect(() => {
    const beaten = guardians > previous.current;
    previous.current = guardians;
    // Les gardiens peuvent tomber en rafale : pas plus d'une fanfare toutes les 8 s.
    if (beaten && performance.now() - last.current > 8000) {
      last.current = performance.now();
      jingle('guardian');
    }
  }, [guardians, jingle]);

  const heard = useRef(null);
  useEffect(() => {
    if (toast && heard.current !== toast.key) jingle('achievement');
    heard.current = toast?.key ?? null;
  }, [toast, jingle]);
}

export default function App() {
  const game = useGame();
  const { state, click, buy, load, reset, dismissReport } = game;
  const { soundRef, volume, muted, play, changeVolume, toggleMute } = useSound();
  const alerts = useExpeditionAlerts(state.expeditions);
  const { toast, skipNext } = useAchievementToast(state.achievements);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('guild');
  const [buyMode, setBuyMode] = useState(loadBuyMode);
  const [realmChoice, setRealmChoice] = useState(() => localStorage.getItem('realm'));
  const [sealing, setSealing] = useState(null); // royaume découvert, le temps de l'animation
  const realm = currentRealm(state.legacy.seals, realmChoice);
  const guardian = isGuardian(state.bossLevel);
  const music = useMusic(realm, guardian, muted ? 0 : volume);
  useJingles(music.jingle, state.bossLevel, toast);
  const stateRef = useRef(state);

  useEffect(() => {
    document.documentElement.dataset.realm = realm.id;
  }, [realm]);

  useEffect(() => {
    if (realmChoice) localStorage.setItem('realm', realmChoice);
    else localStorage.removeItem('realm');
  }, [realmChoice]);

  useEffect(() => {
    if (!sealing) return;
    const timer = setTimeout(() => setSealing(null), 3200);
    return () => clearTimeout(timer);
  }, [sealing]);

  function handleSeal() {
    const seals = state.legacy.seals + 1;
    // Un nouveau royaume s'affiche d'office ; sinon le choix du joueur est conservé.
    const found = REALMS.find((item) => item.seals === seals);
    if (found) setRealmChoice(null);
    setSealing({ key: seals, name: found?.name ?? realm.name });
    music.jingle('seal');
    game.seal();
    close();
  }

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    localStorage.setItem('buyMode', buyMode);
  }, [buyMode]);

  function handleClick() {
    click();
    play();
  }

  // Le bouton n'est actif que si l'achat est possible, donc un clic vaut achat.
  const handleBuy = useCallback(
    (index) => {
      const { firstBuyMessage, name } = CHARACTERS[index];
      // Une seule fois par héros, même après un sceau.
      if (firstBuyMessage && !heroKnown(index, stateRef.current)) {
        setModal({ type: 'unlock', title: name, message: firstBuyMessage });
      }
      buy(index, buyMode);
    },
    [buy, buyMode],
  );
  const openHero = useCallback((index) => setModal({ type: 'hero', index }), []);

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

  const navButton = (type, label) => (
    <button type="button" className="btn" onClick={() => setModal({ type })}>
      {label}
    </button>
  );

  return (
    <>
      <Particles className="weather" settings={realm.particles} />

      <header className="topbar">
        <h1>
          <img src={`${import.meta.env.BASE_URL}art/ui/sword.png`} alt="" width="48" height="48" />
          Donjon <em>Clicker</em>
        </h1>
        <nav>
          {navButton('rules', 'Comment jouer')}
          {navButton('stats', 'Statistiques')}
          {navButton('save', 'Sauvegarde')}
          <SoundMenu
            effects={{
              volume,
              muted,
              onVolumeChange: changeVolume,
              onToggleMute: toggleMute,
            }}
            music={{
              volume: music.volume,
              muted: music.muted,
              onVolumeChange: music.changeVolume,
              onToggleMute: music.toggleMute,
            }}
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
        <section className={guardian ? 'hero hero--guardian panel' : 'hero panel'} aria-label="Combat">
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
            weather={<Particles className="arena__weather" settings={realm.particles} />}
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
            <div title="Gardiens vaincus, reliques et succès">
              <dt>bonus de dégâts</dt>
              <dd>+{Math.round((multiplier - 1) * 100)} %</dd>
            </div>
          </dl>
          <p className="hint">Frappez le boss : chaque dégât vous rapporte de l'or.</p>
          <p className="hint">{realm.name}</p>
          <Banter counts={state.counts} realm={realm.id} />
        </section>

        <section className="shop panel" aria-label="Guilde, expéditions, bestiaire et succès">
          <div className="shop__head">
            <h2 className="tabs">
              {tabButton('guild', 'La guilde')}
              {tabButton('expeditions', 'Expéditions', ready)}
              {tabButton('bestiary', 'Bestiaire')}
              {tabButton('achievements', 'Succès')}
              {tabButton('prestige', 'Prestige')}
            </h2>
            <p>
              <strong>{recruited}</strong> / {CHARACTERS.length} héros
            </p>
          </div>

          {tab === 'guild' && (
            <div className="buy-modes" role="group" aria-label="Quantité achetée">
              <span>Acheter</span>
              {BUY_MODES.map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={buyMode === mode ? 'btn btn--primary' : 'btn'}
                  aria-pressed={buyMode === mode}
                  title={mode === 'milestone' ? "Jusqu'au prochain palier" : undefined}
                  onClick={() => setBuyMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {tab === 'expeditions' && (
            <Expeditions
              counts={state.counts}
              expeditions={state.expeditions}
              relics={state.relics}
              now={state.time}
              dps={dps}
              slots={expeditionSlots(state.counts)}
              alerts={alerts}
              durationFactor={durationFactor(state.legacy)}
              onPrepare={(id) => setModal({ type: 'team', id })}
              onClaim={game.claimExpedition}
              onRecall={game.recallExpedition}
            />
          )}

          {tab === 'bestiary' && (
            <Bestiary
              state={state}
              onOpenHero={openHero}
              onOpenBoss={(index) => setModal({ type: 'boss', index })}
            />
          )}

          {tab === 'achievements' && <Achievements state={state} />}

          {tab === 'prestige' && (
            <Prestige
              legacy={state.legacy}
              recruited={recruited}
              realm={realm}
              onRealm={setRealmChoice}
              onSeal={() => setModal({ type: 'seal' })}
              onBuy={game.buyTalent}
            />
          )}

          <ul className="grid" hidden={tab !== 'guild'}>
            {CHARACTERS.map((character, index) => {
              const count = state.counts[index];
              const { quantity, price, affordable } = buyPlan(
                index,
                count,
                state.score,
                buyMode,
                priceFactor(state.legacy),
              );
              const production = heroDps(index, count) * multiplier;
              return (
                <CharacterCard
                  key={character.sprite}
                  index={index}
                  character={character}
                  count={count}
                  quantity={quantity}
                  price={price}
                  production={production}
                  gain={heroDps(index, count + quantity) * multiplier - production}
                  milestone={nextMilestone(count)}
                  affordable={affordable}
                  progress={Math.min(100, Math.floor((state.score / price) * 100))}
                  away={busy.has(index)}
                  onBuy={handleBuy}
                  onOpen={openHero}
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

      {sealing && (
        <div key={sealing.key} className="sealing" role="status">
          <span className="sealing__rune" aria-hidden="true" />
          <p>
            Le donjon est scellé.
            <br />
            {sealing.name}
          </p>
        </div>
      )}

      <div className="toasts" role="status">
        {toast && (
          <p key={toast.key} className="toast">
            {toast.text}
          </p>
        )}
      </div>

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
          durationFactor={durationFactor(state.legacy)}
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
      {modal?.type === 'stats' && (
        <Modal title="Statistiques" onClose={close} actions={closeButton('Fermer')}>
          <Statistics state={state} />
        </Modal>
      )}
      {modal?.type === 'save' && (
        <SaveManager
          state={state}
          onClose={close}
          onImport={(saved) => {
            skipNext();
            load(saved);
            close();
          }}
        />
      )}
      {modal?.type === 'hero' && <HeroSheet index={modal.index} state={state} onClose={close} />}
      {modal?.type === 'boss' && (
        <BossSheet index={modal.index} state={state} onClose={close} />
      )}
      {modal?.type === 'seal' && (
        <Modal
          title="Sceller le donjon ?"
          onClose={close}
          actions={
            <>
              <button type="button" className="btn" onClick={close}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleSeal}
              >
                Sceller (+{shardsFor(recruited)} éclats)
              </button>
            </>
          }
        >
          <p>
            <strong>Vous perdez :</strong> or, héros, étages, bonus des gardiens et expéditions en
            cours, y compris le butin non récupéré.
          </p>
          <p>
            <strong>Vous gardez :</strong> éclats, talents, reliques, succès, bestiaire et
            statistiques.
          </p>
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
          <p>
            Tout sera perdu : or, héros, étages, reliques, succès, statistiques, éclats et
            talents.
          </p>
        </Modal>
      )}
    </>
  );
}
