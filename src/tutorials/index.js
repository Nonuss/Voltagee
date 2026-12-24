// Tutorials: große Projekte in Kapiteln. Der Aufbau steht in aufbau.json und kommt aus werkzeug/legen.mjs
import anfang from './anfang.js';
import ampel from './ampel.js';
import simon from './simon.js';
import radar from './radar.js';
import alarm from './alarm.js';
import lueftung from './lueftung.js';
import synth from './synth.js';
import strom from './strom.js';
import lichter from './lichter.js';
import fahrwerk from './fahrwerk.js';

export const TUTORIALS = [strom, anfang, ampel, simon, lichter, synth, radar, fahrwerk, lueftung, alarm];
export const tutorial = (id) => TUTORIALS.find((t) => t.id === id);
