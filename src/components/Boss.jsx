import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../game/balance.js';
import { bossForLevel } from '../game/bosses.js';
import { createClickLimiter } from '../game/clickLimiter.js';
import { formatNumber, isGuardian } from '../game/logic.js';

const ART = `${import.meta.env.BASE_URL}art`;
const HP_REFRESH = 300; // millisecondes

/** Valeur relevée à intervalle fixe, pour qu'un chiffre qui change sans cesse reste lisible. */
function useSampled(value, delay) {
  const latest = useRef(value);
  const [sampled, setSampled] = useState(value);

  useEffect(() => {
    latest.current = value;
  }, [value]);

  useEffect(() => {
    const timer = setInterval(() => setSampled(latest.current), delay);
    return () => clearInterval(timer);
  }, [delay]);

  return sampled;
}

export default function Boss({ level, hp, maxHp, clickDamage, onClick, weather }) {
  const hitRef = useRef(null);
  const nextId = useRef(0);
  const lastWarning = useRef(-Infinity);
  const [allowClick] = useState(() => createClickLimiter(BALANCE.maxClicksPerSecond));
  const [floaters, setFloaters] = useState([]);
  const [startLevel, setStartLevel] = useState(level);
  // Après une réinitialisation, on repart de l'étage 1 pour que les explosions reviennent.
  if (level < startLevel) setStartLevel(level);
  const boss = bossForLevel(level);
  const ratio = Math.max(0, hp / maxHp);
  // Seul le chiffre est ralenti : la barre suit les dégâts en direct.
  const shownHp = useSampled(hp, HP_REFRESH);

  function addFloater(event, text, warning = false) {
    const box = event.currentTarget.getBoundingClientRect();
    // Un clic au clavier n'a pas de position : le texte part du centre.
    const fromKeyboard = event.detail === 0;
    const floater = {
      id: nextId.current++,
      // Léger décalage pour que les coups répétés ne se superposent pas.
      x: (fromKeyboard ? box.width / 2 : event.clientX - box.left) + (Math.random() - 0.5) * 60,
      // L'avertissement passe au-dessus des chiffres de dégâts.
      y: (fromKeyboard ? box.height / 2 : event.clientY - box.top) - (warning ? 60 : 0),
      text,
      warning,
    };
    setFloaters((list) => [...list.slice(-11), floater]);
  }

  function handleClick(event) {
    // Les clics fabriqués par un script ne comptent pas.
    if (!event.nativeEvent.isTrusted) return;

    const now = performance.now();
    if (!allowClick(now)) {
      if (now - lastWarning.current > 1000) {
        lastWarning.current = now;
        addFloater(event, 'Trop vite !', true);
      }
      return;
    }

    onClick();
    hitRef.current.animate(
      [
        { transform: 'translateX(0)', filter: 'brightness(3)' },
        { transform: 'translateX(-7px)', filter: 'brightness(1.8)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(0)', filter: 'brightness(1)' },
      ],
      { duration: 160 },
    );
    addFloater(event, `-${formatNumber(clickDamage)}`);
  }

  return (
    <div className="boss">
      <p className={isGuardian(level) ? 'boss__level boss__level--guardian' : 'boss__level'}>
        Étage {level}
        {isGuardian(level) && ' · Gardien'}
      </p>
      <h2 className="boss__name">{boss.name}</h2>

      <div
        className="hpbar"
        role="meter"
        aria-label="Points de vie du boss"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.ceil(ratio * 100)}
      >
        <div className="hpbar__fill" style={{ width: `${ratio * 100}%` }} />
        <span>
          {formatNumber(Math.ceil(shownHp)).replace('.00', '')} PV
        </span>
      </div>

      <button type="button" className="arena" onClick={handleClick} aria-label={`Frapper ${boss.name}`}>
        <span className="arena__float">
          <span ref={hitRef} className="arena__hit">
            <span
              key={boss.sprite}
              className="sprite"
              style={{
                width: boss.width,
                height: boss.height,
                backgroundImage: `url(${ART}/bosses/${boss.sprite}.png)`,
                scale: boss.scale,
                animationDuration: `${boss.frames * 0.13}s`,
                animationTimingFunction: `steps(${boss.frames})`,
                '--strip': `${boss.width * boss.frames}px`,
              }}
            />
          </span>
        </span>

        {weather}

        {/* Explosion à chaque boss vaincu : la clé relance l'animation. */}
        {level > startLevel && <span key={level} className="burst" aria-hidden="true" />}

        {floaters.map((f) => (
          <span
            key={f.id}
            className={f.warning ? 'floater floater--warning' : 'floater'}
            style={{ left: f.x, top: f.y }}
            onAnimationEnd={() => setFloaters((list) => list.filter((item) => item.id !== f.id))}
            aria-hidden="true"
          >
            {f.text}
          </span>
        ))}
      </button>
    </div>
  );
}
