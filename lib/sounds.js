let audioContext;

export function soundsAreEnabled() {
  if (typeof window === "undefined") return true;
  try {
    const stored = JSON.parse(localStorage.getItem("athlete-profile-v1") || "null");
    return stored?.state?.soundsEnabled !== false;
  } catch {
    return true;
  }
}

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!audioContext) audioContext = new AudioCtx();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  } catch {
    return null;
  }
}

function tone({
  frequency = 440,
  duration = 0.12,
  type = "sine",
  gain = 0.06,
  delay = 0,
  endFrequency,
}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (typeof endFrequency === "number") {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(1, endFrequency),
      now + duration,
    );
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playRestCompleteSound() {
  if (!soundsAreEnabled()) return;
  tone({ frequency: 880, duration: 0.18, gain: 0.07, type: "sine" });
  tone({ frequency: 660, duration: 0.22, gain: 0.06, delay: 0.12, type: "sine" });
}

export function playCelebrationSound() {
  if (!soundsAreEnabled()) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((frequency, index) => {
    tone({
      frequency,
      duration: 0.22,
      gain: 0.06,
      delay: index * 0.09,
      type: "triangle",
    });
  });
  tone({ frequency: 1318.5, duration: 0.35, gain: 0.045, delay: 0.38, type: "sine" });
}

export function playActionSound() {
  if (!soundsAreEnabled()) return;
  tone({ frequency: 520, duration: 0.07, gain: 0.035, type: "square" });
  tone({ frequency: 780, duration: 0.06, gain: 0.025, delay: 0.03, type: "sine" });
}

export function playCountdownSound() {
  if (!soundsAreEnabled()) return;
  tone({ frequency: 740, duration: 0.08, gain: 0.04, type: "square" });
}

export function playWorkSound() {
  if (!soundsAreEnabled()) return;
  tone({ frequency: 880, duration: 0.12, gain: 0.07, type: "triangle" });
  tone({ frequency: 1046.5, duration: 0.12, gain: 0.05, delay: 0.08, type: "sine" });
}

export function playIntervalRestSound() {
  if (!soundsAreEnabled()) return;
  tone({ frequency: 660, duration: 0.16, gain: 0.06, type: "sine" });
  tone({ frequency: 440, duration: 0.18, gain: 0.05, delay: 0.1, type: "sine" });
}
