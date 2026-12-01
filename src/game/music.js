// Musique générative : tout est synthétisé par Web Audio, aucun fichier à charger. Un bourdon,
// des notes tirées au hasard dans la gamme du royaume, un bruit de fond, et un battement de
// cœur devant les gardiens.

const AHEAD = 0.3; // secondes programmées à l'avance

const pitch = (root, semitones) => root * Math.pow(2, semitones / 12);

export function createMusic(context) {
  const output = context.createGain(); // volume de la musique
  output.gain.value = 0;
  output.connect(context.destination);

  const effects = context.createGain(); // volume des jingles
  effects.connect(context.destination);

  // Écho commun : donne la sensation d'une grande salle de pierre.
  const echo = context.createDelay(1);
  echo.delayTime.value = 0.43;
  const feedback = context.createGain();
  feedback.gain.value = 0.38;
  const muffle = context.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 1800;
  echo.connect(muffle).connect(feedback).connect(echo);
  muffle.connect(output);

  // Deux secondes de bruit blanc, réutilisées par le vent, les braises et les gouttes.
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  let realm = null;
  let background = [];
  let guardian = false;
  let timer = null;
  let nextBeat = 0;
  let beat = 0;
  let step = 0; // position de la mélodie dans la gamme

  /** Une note brève : attaque rapide puis extinction. */
  function note(frequency, at, { wave, length, level, to = output, send = false, glide }) {
    const oscillator = context.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (glide) oscillator.frequency.exponentialRampToValueAtTime(glide, at + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(to);
    if (send) gain.connect(echo);
    oscillator.start(at);
    oscillator.stop(at + length + 0.05);
  }

  function stopBackground() {
    const end = context.currentTime + 1.5;
    for (const { gain, sources } of background) {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.4);
      for (const source of sources) source.stop(end);
    }
    background = [];
  }

  /** Une couche continue : des sources filtrées, avec un fondu à l'entrée. */
  function layer(sources, filterType, frequency, level, q = 1) {
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(level, context.currentTime, 1);
    for (const source of sources) {
      source.connect(filter);
      source.start();
    }
    filter.connect(gain).connect(output);
    background.push({ gain, sources: [...sources] });
    return filter;
  }

  function startBackground() {
    stopBackground();
    const { root, noise: kind } = realm.music;

    // Bourdon : la fondamentale et sa quinte, légèrement désaccordées.
    const drone = [root / 2, (root / 2) * 1.004, root * 0.75].map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = frequency;
      return oscillator;
    });
    const filter = layer(drone, 'lowpass', 260, 0.07);
    // Le filtre s'ouvre et se referme lentement, comme une respiration.
    const breath = context.createOscillator();
    breath.frequency.value = 0.06;
    const depth = context.createGain();
    depth.gain.value = 130;
    breath.connect(depth).connect(filter.frequency);
    breath.start();
    background.at(-1).sources.push(breath);

    if (kind === 'wind') {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const wind = layer([source], 'bandpass', 500, 0.09, 4);
      const gust = context.createOscillator();
      gust.frequency.value = 0.11;
      const strength = context.createGain();
      strength.gain.value = 260;
      gust.connect(strength).connect(wind.frequency);
      gust.start();
      background.at(-1).sources.push(gust);
    }
  }

  /** Bruits ponctuels : gouttes d'eau ou crépitements. */
  function ambientNoise(at) {
    const kind = realm.music.noise;
    if (kind === 'drops' && Math.random() < 0.2) {
      const start = 900 + Math.random() * 900;
      note(start, at + Math.random() * realm.music.beat, {
        wave: 'sine',
        length: 0.09,
        level: 0.06,
        glide: start * 1.8,
        send: true,
      });
    }
    if (kind === 'crackle') {
      for (let i = 0; i < 3; i++) {
        const source = context.createBufferSource();
        source.buffer = noise;
        const filter = context.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2500;
        const gain = context.createGain();
        const start = at + Math.random() * realm.music.beat;
        gain.gain.setValueAtTime(0.02 + Math.random() * 0.05, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.03);
        source.connect(filter).connect(gain).connect(output);
        source.start(start, Math.random(), 0.04);
      }
    }
  }

  function playBeat(at) {
    const { root, scale, density, wave, beat: length } = realm.music;

    // La mélodie se promène de proche en proche sur deux octaves.
    if (Math.random() < density) {
      step = Math.max(0, Math.min(scale.length * 2 - 1, step + Math.floor(Math.random() * 5) - 2));
      const semitones = scale[step % scale.length] + 12 * Math.floor(step / scale.length);
      note(pitch(root * 2, semitones), at, {
        wave,
        length: length * 2.2,
        level: wave === 'sawtooth' ? 0.04 : 0.11,
        send: true,
      });
    }
    // Une basse tous les huit temps.
    if (beat % 8 === 0) {
      const degree = beat % 16 === 0 ? 0 : scale[2];
      note(pitch(root, degree), at, { wave: 'triangle', length: length * 6, level: 0.12 });
    }
    if (guardian) {
      for (const offset of [0, 0.22]) {
        note(70, at + offset, { wave: 'sine', length: 0.25, level: offset ? 0.2 : 0.3, glide: 38 });
      }
    }
    ambientNoise(at);
    beat++;
  }

  function schedule() {
    // Après une pause, on repart du présent sans rattraper les temps manqués.
    if (nextBeat < context.currentTime) nextBeat = context.currentTime + 0.05;
    while (nextBeat < context.currentTime + AHEAD) {
      playBeat(nextBeat);
      nextBeat += realm.music.beat;
    }
  }

  const JINGLES = {
    achievement: [[0, 7, 12], 0.09, 'triangle'],
    guardian: [[0, 0, 7, 12, 16], 0.12, 'square'],
    seal: [[12, 7, 4, 0, -12], 0.22, 'sine'],
  };

  return {
    setRealm(next) {
      if (next === realm) return;
      realm = next;
      step = 2;
      if (timer) startBackground();
    },
    setGuardian(value) {
      guardian = value;
    },
    /** volume entre 0 et 1 ; 0 arrête la musique. */
    setVolume(volume) {
      output.gain.setTargetAtTime(volume, context.currentTime, 0.3);
      if (volume > 0 && !timer) {
        startBackground();
        timer = setInterval(schedule, 100);
      } else if (volume === 0 && timer) {
        clearInterval(timer);
        timer = null;
        stopBackground();
      }
    },
    jingle(name, volume) {
      if (volume <= 0) return;
      const [notes, gap, wave] = JINGLES[name];
      effects.gain.value = volume;
      notes.forEach((semitones, index) =>
        note(pitch(440, semitones), context.currentTime + index * gap, {
          wave,
          length: name === 'seal' ? 1.6 : 0.35,
          level: wave === 'square' ? 0.06 : 0.14,
          to: effects,
        }),
      );
    },
    dispose() {
      clearInterval(timer);
      timer = null;
    },
  };
}
