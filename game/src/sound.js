// Tiny WebAudio blips, created only after a real user gesture so browsers allow them.
// Screenshot scenes never create one: the game stays silent there.
let context = null;

function ac() {
  if (context === null) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

function blip(freq, dur, type, gain) {
  const c = ac();
  if (c === null) return;
  try {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch {
    // Sound is garnish: a failure never stops the game.
  }
}

export const sound = {
  unlock() {
    ac();
  },
  plant() {
    blip(420, 0.08, 'sine', 0.1);
  },
  water() {
    blip(880, 0.06, 'sine', 0.07);
    setTimeout(() => blip(660, 0.08, 'sine', 0.07), 70);
  },
  harvest() {
    blip(523, 0.09, 'triangle', 0.11);
    setTimeout(() => blip(784, 0.12, 'triangle', 0.11), 80);
  },
  weed() {
    blip(220, 0.1, 'sawtooth', 0.08);
  },
  season() {
    blip(392, 0.1, 'triangle', 0.09);
    setTimeout(() => blip(523, 0.12, 'triangle', 0.09), 90);
  },
};
