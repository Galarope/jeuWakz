import { useCallback, useEffect, useReducer, useRef } from 'react';
import { gameReducer, loadGame, saveGame } from './logic.js';

const SAVE_EVERY = 10_000;

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Une seule boucle. Elle se base sur l'heure réelle : au retour d'une absence, la première
  // image rattrape le temps écoulé.
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      dispatch({ type: 'advance', now: Date.now() });
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Sauvegarde après chaque achat, boss vaincu, expédition ou réinitialisation.
  useEffect(() => {
    saveGame(stateRef.current);
  }, [state.counts, state.bossLevel, state.expeditions, state.achievements, state.legacy]);

  // Et régulièrement, ou quand on quitte la page. L'heure enregistrée est celle du dernier
  // instant simulé : sauvegarder un onglet en veille ne fait donc rien perdre.
  useEffect(() => {
    const save = () => saveGame(stateRef.current);
    const timer = setInterval(save, SAVE_EVERY);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', save);
    };
  }, []);

  const click = useCallback(() => dispatch({ type: 'click' }), []);
  const buy = useCallback((index, mode) => dispatch({ type: 'buy', index, mode }), []);
  const load = useCallback((saved) => dispatch({ type: 'load', state: saved }), []);
  const seal = useCallback(() => dispatch({ type: 'seal', now: Date.now() }), []);
  const buyTalent = useCallback((id) => dispatch({ type: 'talent', id }), []);
  const reset = useCallback(() => dispatch({ type: 'reset', now: Date.now() }), []);
  const dismissReport = useCallback(() => dispatch({ type: 'dismissReport' }), []);

  const sendExpedition = useCallback(
    (expedition, team) => dispatch({ type: 'sendExpedition', expedition, team, now: Date.now() }),
    [],
  );
  const claimExpedition = useCallback(
    (id) => dispatch({ type: 'claimExpedition', id, now: Date.now() }),
    [],
  );
  const recallExpedition = useCallback((id) => dispatch({ type: 'recallExpedition', id }), []);

  return {
    state,
    click,
    buy,
    load,
    seal,
    buyTalent,
    reset,
    dismissReport,
    sendExpedition,
    claimExpedition,
    recallExpedition,
  };
}
