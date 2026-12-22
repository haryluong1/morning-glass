// Original swing progression. The browser synthesizes the piano, bass and brush.
export function jazz() {
  const ctx = new AudioContext(),
    volume = ctx.createGain();
  volume.connect(ctx.destination);
  volume.gain.value = 0.15;
  const chords = [
    [48, 55, 59, 62, 64],
    [45, 55, 59, 60, 64],
    [38, 53, 57, 60, 64],
    [43, 53, 57, 59, 62],
    [41, 52, 55, 57, 60],
    [40, 50, 55, 59, 62],
    [38, 53, 57, 60, 64],
    [43, 53, 56, 59, 62],
  ];
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function note(n: number, t: number, d: number, v: number) {
    const level = ctx.createGain();
    level.connect(volume);
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(v, t + 0.013);
    level.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (n === 0) {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.connect(level);
      s.start(t);
      return;
    }
    for (const mult of [1, 2, 3]) {
      const osc = ctx.createOscillator(),
        g = ctx.createGain();
      osc.frequency.value = 440 * Math.pow(2, (n - 69) / 12) * mult;
      g.gain.value = 1 / (mult * mult);
      osc.connect(g).connect(level);
      osc.start(t);
      osc.stop(t + d);
    }
  }
  let stamp = ctx.currentTime,
    bar = 0;
  function fill() {
    while (stamp < ctx.currentTime + 1) {
      const c = chords[bar % 8],
        beat = 60 / 84;
      for (let j = 0; j < 4; j++) {
        const t = stamp + j * beat;
        note(c[0] + [0, 7, 12, 7][j], t, 0.88, 0.33);
        note(0, t, 0.08, 0.042);
        if (j % 2) note(0, t + 0.66 * beat, 0.07, 0.025);
      }
      for (const x of [0, 1.66, 3])
        c.slice(1).forEach((n, i) =>
          note(n, stamp + x * beat + i * 0.009, 1.65, 0.088),
        );
      [0, 0.66, 2, 2.66].forEach((x, i) =>
        note(c[1 + ((bar + i) % 4)] + 12, stamp + x * beat, 1, 0.09),
      );
      stamp += beat * 4;
      bar++;
    }
  }
  fill();
  const timer = setInterval(fill, 500);
  return {
    duck: (on: boolean, level: number) =>
      volume.gain.setTargetAtTime(
        (on ? 0.035 : 0.15) * level,
        ctx.currentTime,
        0.2,
      ),
    stop: () => {
      clearInterval(timer);
      void ctx.close();
    },
  };
}
