import { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/characters.js';
import { HERO_LINES, REALM_LINES } from '../game/lines.js';

const ART = `${import.meta.env.BASE_URL}art`;
const EVERY = 14_000;

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** De temps en temps, un héros de la guilde dit quelque chose. */
export default function Banter({ counts, realm }) {
  const [speech, setSpeech] = useState(null);
  const latest = useRef({ counts, realm });
  const hasHeroes = counts.some((count) => count > 0);

  useEffect(() => {
    latest.current = { counts, realm };
  }, [counts, realm]);

  useEffect(() => {
    if (!hasHeroes) {
      setSpeech(null);
      return;
    }
    function speak() {
      const { counts, realm } = latest.current;
      const index = pick(counts.map((count, i) => (count ? i : -1)).filter((i) => i >= 0));
      const { sprite, name } = CHARACTERS[index];
      // Une fois sur quatre, une remarque sur les lieux.
      const text = Math.random() < 0.25 ? pick(REALM_LINES[realm]) : HERO_LINES[sprite];
      setSpeech({ sprite, name, text, key: performance.now() });
    }
    speak();
    const timer = setInterval(speak, EVERY);
    return () => clearInterval(timer);
    // Un changement de royaume fait réagir tout de suite.
  }, [hasHeroes, realm]);

  if (!speech) return null;
  return (
    <figure key={speech.key} className="banter">
      <img src={`${ART}/heroes/${speech.sprite}.png`} alt="" width="48" height="48" />
      <blockquote>
        <p>« {speech.text} »</p>
        <figcaption>{speech.name}</figcaption>
      </blockquote>
    </figure>
  );
}
