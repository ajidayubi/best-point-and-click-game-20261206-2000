// Tiny WebAudio synth: no audio files, no network. Every sound is a few
// oscillators shaped by a gain envelope. Mute toggles with M. Audio only
// starts after a user gesture (the browser's rule); every call is guarded
// so a headless or silent run never throws.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let crackleTimer = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, when, dur, type, vol) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, c.currentTime + when);
      g.gain.linearRampToValueAtTime(vol || 0.12, c.currentTime + when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + when);
      o.stop(c.currentTime + when + dur + 0.05);
    } catch { /* silent */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    click() { tone(660, 0, 0.06, 'triangle', 0.05); },
    pickup() { tone(523, 0, 0.12, 'sine', 0.1); tone(784, 0.08, 0.18, 'sine', 0.1); },
    fail() { tone(196, 0, 0.18, 'sine', 0.08); tone(147, 0.1, 0.22, 'sine', 0.07); },
    success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.1)); },
    win() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.12, 0.45, 'sine', 0.1)); },
    crackleStart() {
      if (crackleTimer) return;
      crackleTimer = setInterval(() => {
        if (muted) return;
        tone(90 + Math.random() * 120, 0, 0.05, 'sawtooth', 0.015);
      }, 140);
    },
    crackleStop() {
      if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
    },
  };
}

// A silent stand-in for tests and headless runs.
export function createSilentAudio() {
  const noop = () => {};
  return {
    unlock: noop, toggleMute: () => false, muted: false,
    click: noop, pickup: noop, fail: noop, success: noop, win: noop,
    crackleStart: noop, crackleStop: noop,
  };
}
