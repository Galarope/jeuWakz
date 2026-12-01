import { useCallback, useEffect, useRef, useState } from 'react';
import { createMusic } from './music.js';

const DEFAULT_VOLUME = 0.5;

function loadVolume() {
  const saved = parseFloat(localStorage.getItem('musicVolume'));
  return saved >= 0 && saved <= 1 ? saved : DEFAULT_VOLUME;
}

function loadMuted() {
  // Qui avait coupé le son du jeu ne doit pas être surpris par la musique.
  return (localStorage.getItem('musicMuted') ?? localStorage.getItem('muted')) === 'true';
}

export function useMusic(realm, guardian, effectsVolume) {
  const [volume, setVolume] = useState(loadVolume);
  const [muted, setMuted] = useState(loadMuted);
  const [engine, setEngine] = useState(null);
  const contextRef = useRef(null);

  // Les navigateurs n'autorisent le son qu'après un geste du joueur.
  useEffect(() => {
    if (!window.AudioContext) return;
    let music = null;

    function unlock() {
      if (!contextRef.current) {
        contextRef.current = new AudioContext();
        music = createMusic(contextRef.current);
        setEngine(music);
      }
      if (!document.hidden) contextRef.current.resume();
    }
    // Onglet caché : on suspend, l'horloge du navigateur ralentie hacherait la musique.
    function onVisibility() {
      if (document.hidden) contextRef.current?.suspend();
      else contextRef.current?.resume();
    }

    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
      music?.dispose();
      contextRef.current?.close();
      contextRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!engine) return;
    engine.setRealm(realm);
    engine.setGuardian(guardian);
    engine.setVolume(muted ? 0 : volume);
  }, [engine, realm, guardian, muted, volume]);

  useEffect(() => {
    localStorage.setItem('musicVolume', volume);
    localStorage.setItem('musicMuted', muted);
  }, [volume, muted]);

  const jingle = useCallback(
    (name) => engine?.jingle(name, effectsVolume),
    [engine, effectsVolume],
  );

  function changeVolume(value) {
    setVolume(value);
    setMuted(false);
  }

  function toggleMute() {
    if (volume === 0) changeVolume(DEFAULT_VOLUME);
    else setMuted((m) => !m);
  }

  return { volume, muted, changeVolume, toggleMute, jingle };
}
