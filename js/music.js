// "Jingle Bells" (James Lord Pierpont, 1857, public domain), played three ways with Web Audio.
const Music = (() => {
  // [MIDI note, length in beats]; 0 is a rest
  const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69, B = 71, lowG = 55, lowA = 57, lowB = 59;
  const verse = [
    [lowG,1],[E,1],[D,1],[C,1],[lowG,3],[lowG,.5],[lowG,.5], [lowG,1],[E,1],[D,1],[C,1],[lowA,4],
    [lowA,1],[F,1],[E,1],[D,1],[lowB,4], [G,1],[G,1],[F,1],[D,1],[E,4],
  ];
  const line = [
    [E,1],[E,1],[E,2], [E,1],[E,1],[E,2], [E,1],[G,1],[C,1.5],[D,.5], [E,4],
    [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5],
  ];
  const chorus = [
    ...line, [E,1],[D,1],[D,1],[E,1], [D,2],[G,2],
    ...line, [G,1],[G,1],[F,1],[D,1], [C,4],
  ];
  // one bass root per bar of four beats
  const verseBass = [48,48,48,53, 53,43,43,48];
  const chorusBass = [48,48,48,48, 53,48,50,43, 48,48,48,48, 53,48,43,48];
  const SONG = [...verse, ...chorus], BASS = [...verseBass, ...chorusBass];

  const TRACKS = {
    jolly:  { bpm: 176, gain: 1.4 },
    creepy: { bpm: 112, gain: 0.8 },     // slower, with some notes slightly off pitch
    boss:   { bpm: 224, gain: 1.3 },     // fast, minor, drums and clashing stabs
  };

  const hz = (note, cents = 0) => 440 * 2 ** ((note - 69 + cents / 100) / 12);

  function create(ctx) {
    let name = null, out = null, noise = null, index = 0, beat = 0, time = 0, muted = false;
    const master = ctx.createGain();
    master.connect(ctx.destination);

    function tone(freq, at, length, type, volume, endFreq) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, at);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + length);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(out);
      osc.start(at);
      osc.stop(at + length + 0.02);
    }

    function hiss(at, length, volume, highpass) {       // sleigh bells and drums
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0, seed = 7; i < d.length; i++) {
          seed = (seed * 16807) % 2147483647;
          d[i] = seed / 1073741823 - 1;
        }
      }
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = noise;
      filter.type = "highpass";
      filter.frequency.value = highpass;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      src.connect(filter).connect(gain).connect(out);
      src.start(at);
      src.stop(at + length);
    }

    // one melody note plus whatever accompaniment starts while it lasts
    function play(note, length) {
      const spb = 60 / TRACKS[name].bpm, held = length * spb;
      if (name === "jolly") {
        tone(hz(note + 12), time, held * 0.9, "square", 0.026);
        tone(hz(note + 24), time, Math.min(held, 0.35), "sine", 0.018);
      } else if (name === "creepy") {
        const cents = [0, 0, 40, 0, 0, -45, 0, 0, 0, 35, 0][index % 11];
        tone(hz(note, cents), time, held * 1.3, "triangle", 0.075);
        if (index % 7 === 0) tone(hz(note + 24, -30), time + spb / 2, held, "sine", 0.012);
      } else {
        const minor = [4, 9].includes(note % 12) ? note - 1 : note;    // E and A go flat
        tone(hz(minor), time, held * 0.8, "sawtooth", 0.04);
        tone(hz(minor + 12, index % 5 === 3 ? 60 : 8), time, held * 0.6, "square", 0.022);
        if (index % 8 === 5) tone(hz(minor + 6), time, spb, "sawtooth", 0.03);   // tritone stab
      }
      // walk the beat: bass, chords and percussion fall on half-beat steps
      for (let b = Math.ceil(beat * 2) / 2; b < beat + length; b += 0.5) {
        const at = time + (b - beat) * spb, root = BASS[Math.floor(b / 4) % BASS.length];
        const onBeat = b % 1 === 0;
        if (name === "jolly") {
          if (onBeat) tone(hz(root + (b % 2 ? 7 : 0)), at, spb * 0.7, "triangle", 0.075);
          if (b % 2 === 1) for (const n of [12, 16, 19]) tone(hz(root + n), at, spb * 0.35, "square", 0.009);
          hiss(at, 0.06, onBeat ? 0.035 : 0.018, 6000);
        } else if (name === "creepy") {
          if (b % 4 === 0) {
            tone(hz(root - 12), at, spb * 3.8, "sine", 0.09);
            tone(hz(root - 12, 25), at, spb * 3.8, "triangle", 0.03);      // wobbling drone
          }
          if (b % 8 === 6) tone(hz(root + 30), at, spb * 1.5, "sine", 0.012, hz(root + 29));
        } else {
          tone(hz(root - 12 + (onBeat ? 0 : 12)), at, spb * 0.45, "sawtooth", 0.055);
          if (b % 1 === 0 && b % 2 === 0) tone(140, at, 0.16, "sine", 0.2, 45);   // kick
          if (b % 2 === 1) hiss(at, 0.12, 0.09, 1500);                             // snare
          hiss(at, 0.03, 0.03, 8000);
          if (b % 16 >= 14) hiss(at + spb / 4, 0.07, 0.07, 2000);                  // drum fill
        }
      }
    }

    function set(track) {
      if (track === name) return;
      name = track;
      if (out) {                                          // fade out whatever was queued
        const old = out;
        old.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        setTimeout(() => old.disconnect(), 500);
        out = null;
      }
      if (!name) return;
      out = ctx.createGain();
      out.gain.value = TRACKS[name].gain;
      out.connect(master);
      index = 0; beat = 0;
      time = ctx.currentTime + 0.08;
    }

    // queue every note that starts before `until` (seconds on the audio clock)
    function schedule(until = ctx.currentTime + 0.2) {
      if (!name) return;
      if (time < ctx.currentTime) time = ctx.currentTime + 0.05;
      while (time < until) {
        const [note, length] = SONG[index];
        play(note, length);
        time += length * 60 / TRACKS[name].bpm;
        beat += length;
        if (++index === SONG.length) { index = 0; beat = 0; }
      }
    }

    return {
      set, schedule,
      get track() { return name; },
      toggle() { muted = !muted; master.gain.value = muted ? 0 : 1; return muted; },
    };
  }

  return { create };
})();
