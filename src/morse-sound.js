import { morseWords } from './morse.js';

// About 15 words per minute.
const UNIT = 0.08;
const PITCH = 600;
const RAMP = 0.005;
// Everything is planned before it plays, so very long code is cut.
const MAX_SIGNALS = 5_000;

// Returns when each signal starts and how long it lasts, counted in the length of a dot.
export function morseSignals(code) {
  const signals = [];
  let time = 0;
  for (const word of morseWords(code)) {
    for (const letter of word) {
      for (const mark of letter) {
        if (signals.length === MAX_SIGNALS) return signals;
        const length = mark === '-' ? 3 : 1;
        signals.push({ start: time, length });
        time += length + 1;
      }
      // Letters are 3 apart and words are 7 apart. One is already counted after each signal.
      time += 2;
    }
    time += 4;
  }
  return signals;
}

export const canPlayMorse = () => typeof AudioContext === 'function';

// Plays the code and calls onEnd once, when it is over or stopped. Returns a function that stops it.
export function playMorse(code, onEnd) {
  const signals = morseSignals(code);
  const context = new AudioContext();
  const tone = new OscillatorNode(context, { frequency: PITCH });
  const volume = new GainNode(context, { gain: 0 });
  tone.connect(volume).connect(context.destination);
  const begin = context.currentTime + 0.1;
  // Short ramps keep each signal from starting and ending with a click.
  for (const { start, length } of signals) {
    const from = begin + start * UNIT;
    const to = from + length * UNIT;
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(0.3, from + RAMP);
    volume.gain.setValueAtTime(0.3, to - RAMP);
    volume.gain.linearRampToValueAtTime(0, to);
  }
  tone.start();

  const { start, length } = signals.at(-1);
  let timer;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    context.close().catch(() => { /* Already closed. */ });
    onEnd();
  };
  timer = setTimeout(stop, ((start + length) * UNIT + 0.3) * 1000);
  return stop;
}
