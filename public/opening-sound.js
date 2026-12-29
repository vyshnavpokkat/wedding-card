export function playOpeningSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;

  try {
    const context = new Audio();
    context.resume().catch(() => {});
    const now = context.currentTime;
    const master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);

    for (const [index, frequency] of [523.25, 783.99, 1046.5].entries()) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      const start = now + index * 0.09;
      tone.type = 'sine';
      tone.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.05);
      tone.connect(gain);
      gain.connect(master);
      tone.start(start);
      tone.stop(start + 1.1);
    }

    const length = Math.ceil(context.sampleRate * 1.25);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
    const air = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    air.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(300, now + 1.2);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    air.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    air.start(now);
    air.stop(now + 1.25);
    setTimeout(() => context.close().catch(() => {}), 1800);
  } catch {
    // Sound is optional when audio playback is unavailable.
  }
}
