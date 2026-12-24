// Tutorials: große Projekte in Kapiteln. Der Aufbau steht in aufbau.json und kommt aus werkzeug/legen.mjs
import anfang from './anfang.js';
import ampel from './ampel.js';
import simon from './simon.js';
import radar from './radar.js';
import alarm from './alarm.js';
import lueftung from './lueftung.js';
import synth from './synth.js';

export const TUTORIALS = [anfang, ampel, simon, synth, radar, lueftung, alarm];
export const tutorial = (id) => TUTORIALS.find((t) => t.id === id);
