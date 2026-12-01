import { useEffect, useRef, useState } from 'react';
import SoundControl from './SoundControl.jsx';

/** Un seul bouton « Audio » qui déplie les réglages du son et de la musique. */
export default function SoundMenu({ effects, music }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);

  // Se referme avec Échap ou un clic ailleurs.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event) {
      if (!ref.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current.focus();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const silent = [effects, music].every(({ muted, volume }) => muted || volume === 0);

  return (
    <div className="sound-menu" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className="btn"
        aria-expanded={open}
        aria-controls="sound-panel"
        onClick={() => setOpen((value) => !value)}
      >
        Audio{silent && ' : coupé'} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div id="sound-panel" className="sound-menu__panel panel">
          <SoundControl label="Son" {...effects} />
          <SoundControl label="Musique" {...music} />
        </div>
      )}
    </div>
  );
}
