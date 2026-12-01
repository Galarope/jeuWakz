import { useEffect, useRef, useState } from 'react';

const DEFAULT_VOLUME = 1;

// Réglages à part de la sauvegarde : réinitialiser le jeu ne les efface pas.
function loadVolume() {
  const saved = parseFloat(localStorage.getItem('volume'));
  return saved >= 0 && saved <= 1 ? saved : DEFAULT_VOLUME;
}

export function useSound() {
  const soundRef = useRef(null);
  const [volume, setVolume] = useState(loadVolume);
  const [muted, setMuted] = useState(() => localStorage.getItem('muted') === 'true');

  useEffect(() => {
    soundRef.current.volume = volume;
    localStorage.setItem('volume', volume);
    localStorage.setItem('muted', muted);
  }, [volume, muted]);

  function play() {
    if (muted || volume === 0) return;
    const sound = soundRef.current;
    sound.currentTime = 0;
    sound.play().catch(() => {});
  }

  function changeVolume(value) {
    setVolume(value);
    setMuted(false);
  }

  function toggleMute() {
    // Curseur à zéro : le bouton remet le volume par défaut.
    if (volume === 0) changeVolume(DEFAULT_VOLUME);
    else setMuted((m) => !m);
  }

  return { soundRef, volume, muted, play, changeVolume, toggleMute };
}
