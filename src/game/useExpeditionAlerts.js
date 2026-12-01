import { useEffect, useRef, useState } from 'react';
import { findExpedition } from './expeditions.js';

const TITLE = 'Donjon Clicker';
const supported = typeof window !== 'undefined' && 'Notification' in window;
const keyOf = (entry) => `${entry.id}-${entry.endsAt}`;

/**
 * Signale les expéditions terminées : compteur dans le titre de l'onglet et, si le joueur
 * l'accepte, notification du navigateur quand l'onglet n'est pas visible.
 * Une horloge à part : la boucle du jeu s'arrête en arrière-plan.
 */
export function useExpeditionAlerts(expeditions) {
  const [wanted, setWanted] = useState(() => localStorage.getItem('notifications') === 'true');
  const [permission, setPermission] = useState(supported ? Notification.permission : 'denied');
  const enabled = wanted && permission === 'granted';
  // Les équipes déjà rentrées à l'ouverture de la page ne sont pas annoncées à nouveau.
  const seen = useRef(null);
  if (seen.current === null) {
    seen.current = new Set(expeditions.filter((e) => e.endsAt <= Date.now()).map(keyOf));
  }

  useEffect(() => {
    function check() {
      const done = expeditions.filter((entry) => entry.endsAt <= Date.now());
      document.title = done.length ? `(${done.length}) ${TITLE}` : TITLE;

      for (const entry of done) {
        if (seen.current.has(keyOf(entry))) continue;
        seen.current.add(keyOf(entry));
        if (!enabled || !document.hidden) continue;
        try {
          const notification = new Notification(TITLE, {
            body: `${findExpedition(entry.type).name} : l'équipe est rentrée !`,
            tag: keyOf(entry),
          });
          notification.onclick = () => {
            window.focus();
            notification.close();
          };
        } catch {
          // Certains navigateurs mobiles refusent ce type de notification : le titre suffit.
        }
      }
    }

    check();
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [expeditions, enabled]);

  async function toggle() {
    let next = !enabled;
    if (next && permission !== 'granted') {
      const answer = await Notification.requestPermission();
      setPermission(answer);
      next = answer === 'granted';
    }
    setWanted(next);
    localStorage.setItem('notifications', next);
  }

  return { supported, enabled, blocked: permission === 'denied', toggle };
}
