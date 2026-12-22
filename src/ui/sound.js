import { app } from './app.js';
let ac, osc, gain, last = 0;
export function setSound(on) { app.sound = on; if (on && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); osc = ac.createOscillator(); osc.type = 'square'; gain = ac.createGain(); gain.gain.value = 0; osc.connect(gain).connect(ac.destination); osc.start(); } ac?.resume(); if (!on && gain) gain.gain.setTargetAtTime(0, ac.currentTime, 0.01); }
export function tickSound() {
  if (!ac || !app.sound) return; let f = 0; if (app.running && app.speed === 1) for (const e of app.sim.els) { if (e.part.type === 'buzzer' && e.st.on) f = 2300; if (e.part.type === 'piezo' && e.st.tone) f = e.st.tone; }
  if (f !== last) { last = f; if (f) osc.frequency.setValueAtTime(Math.min(12000, f), ac.currentTime); gain.gain.setTargetAtTime(f ? 0.035 : 0, ac.currentTime, 0.004); }
}
