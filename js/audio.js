// Lightweight Web Audio API synthesizer for soft ambient music and SFX
window.ShadowAudio = (() => {
  let ctx = null;
  let muted = false;
  let musicInterval = null;
  let musicStarted = false;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, delay = 0) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playMatch(isCorrect) {
    if (isCorrect) {
      playTone(523.25, 0.18, "sine", 0.09, 0);
      playTone(659.25, 0.24, "sine", 0.09, 0.09);
    } else {
      playTone(220, 0.2, "triangle", 0.07, 0);
    }
  }

  function playWin() {
    playTone(523.25, 0.2, "sine", 0.09, 0);
    playTone(659.25, 0.2, "sine", 0.09, 0.1);
    playTone(783.99, 0.35, "sine", 0.1, 0.2);
  }

  function startMusic() {
    if (musicStarted || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    musicStarted = true;

    const notes = [261.63, 329.63, 392.0, 329.63];
    let step = 0;
    musicInterval = setInterval(() => {
      if (!muted) {
        playTone(notes[step % notes.length], 1.1, "sine", 0.025, 0);
        step += 1;
      }
    }, 1200);
  }

  function toggleMute() {
    muted = !muted;
    if (!muted && !musicStarted) {
      startMusic();
    }
    return muted;
  }

  return {
    playMatch,
    playWin,
    startMusic,
    toggleMute,
    isMuted: () => muted
  };
})();
