/** Bouton muet et curseur de volume. */
export default function SoundControl({ volume, muted, onVolumeChange, onToggleMute }) {
  const shown = muted ? 0 : Math.round(volume * 100);

  return (
    <div className="btn sound">
      <button type="button" className="sound__toggle" onClick={onToggleMute} aria-pressed={!muted}>
        Son : {shown === 0 ? 'non' : 'oui'}
      </button>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={shown}
        onChange={(event) => onVolumeChange(event.target.value / 100)}
        aria-label="Volume"
        aria-valuetext={`${shown} %`}
      />
      <output>{shown}%</output>
    </div>
  );
}
