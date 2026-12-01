/** Bouton muet et curseur de volume. */
export default function SoundControl(props) {
  const { label = 'Son', volume, muted, onVolumeChange, onToggleMute } = props;
  const shown = muted ? 0 : Math.round(volume * 100);

  return (
    <div className="btn sound">
      <button type="button" className="sound__toggle" onClick={onToggleMute} aria-pressed={!muted}>
        {label} : {shown === 0 ? 'non' : 'oui'}
      </button>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={shown}
        onChange={(event) => onVolumeChange(event.target.value / 100)}
        aria-label={`Volume : ${label.toLowerCase()}`}
        aria-valuetext={`${shown} %`}
      />
      <output>{shown}%</output>
    </div>
  );
}
