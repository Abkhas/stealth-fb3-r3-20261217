// Tiny WebAudio cue synth: no external files, works offline.
export function createAudio() {
  let ctx = null;
  let enabled = true;
  function ensure() {
    if (!enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.05, slide = 0, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol = 0.03) {
    const c = ensure();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const gain = c.createGain();
    gain.gain.value = vol;
    src.buffer = buf;
    src.connect(gain).connect(c.destination);
    src.start();
  }
  const cues = {
    click: () => tone(520, 0.05, 'triangle', 0.035),
    step: () => tone(130, 0.045, 'sine', 0.018, -20),
    dash: () => { noise(0.08, 0.025); tone(190, 0.08, 'sawtooth', 0.018, -60); },
    marble: () => { tone(880, 0.07, 'triangle', 0.04, 180); tone(620, 0.09, 'triangle', 0.03, 90, 0.06); },
    smoke: () => noise(0.35, 0.03),
    bell: () => { tone(660, 0.5, 'sine', 0.06, -30); tone(990, 0.4, 'sine', 0.035, -40, 0.08); tone(440, 0.7, 'sine', 0.04, -60, 0.16); },
    steal: () => { tone(523, 0.12, 'triangle', 0.05); tone(784, 0.16, 'triangle', 0.05, 0, 0.1); tone(1046, 0.22, 'triangle', 0.045, 0, 0.2); },
    near: () => { tone(330, 0.18, 'sawtooth', 0.035, 120); tone(440, 0.14, 'triangle', 0.03, 80, 0.1); },
    alarm: () => { tone(220, 0.35, 'square', 0.045, -80); tone(180, 0.45, 'square', 0.04, -60, 0.18); },
    exit: () => { tone(392, 0.12, 'triangle', 0.05); tone(523, 0.12, 'triangle', 0.05, 0, 0.1); tone(659, 0.12, 'triangle', 0.05, 0, 0.2); tone(784, 0.3, 'triangle', 0.05, 0, 0.3); },
    wait: () => tone(300, 0.12, 'sine', 0.03, -40),
    denied: () => tone(150, 0.12, 'square', 0.03, -20),
  };
  return {
    play(name) {
      const fn = cues[name];
      if (fn) fn();
    },
    resume() { ensure(); },
    setEnabled(v) { enabled = !!v; },
    isEnabled() { return enabled; },
  };
}
