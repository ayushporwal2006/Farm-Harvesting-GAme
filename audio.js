const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function playTone(freq, type, duration, gainLevel = 0.08, endFreq = null) {
    if (muted) return;
    init();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  return {
    plant: () => playTone(260, 'triangle', 0.12, 0.09, 360),
    water: () => playTone(520, 'sine', 0.16, 0.08, 780),
    fertilize: () => playTone(380, 'triangle', 0.18, 0.08, 560),
    harvest: () => {
      playTone(523, 'sine', 0.09, 0.09);
      setTimeout(() => playTone(659, 'sine', 0.09, 0.09), 65);
      setTimeout(() => playTone(784, 'sine', 0.16, 0.1), 130);
    },
    sell: () => {
      playTone(660, 'sine', 0.08, 0.09);
      setTimeout(() => playTone(880, 'sine', 0.16, 0.1), 70);
    },
    upgrade: () => {
      playTone(440, 'triangle', 0.1, 0.09);
      setTimeout(() => playTone(554, 'triangle', 0.1, 0.09), 80);
      setTimeout(() => playTone(659, 'triangle', 0.2, 0.1), 160);
    },
    error: () => playTone(160, 'sawtooth', 0.14, 0.05, 110),
    nextDay: () => {
      playTone(392, 'sine', 0.18, 0.08);
      setTimeout(() => playTone(523, 'sine', 0.28, 0.08), 140);
    },
    toggleMute: () => {
      muted = !muted;
      return muted;
    }
  };
})();
