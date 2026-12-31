// Der Kurs: zuerst Strom, dann Arduino, dann eigene Projekte. Der Aufbau steht in aufbau.json und kommt aus werkzeug/legen.mjs
import stromkreis from './grund/stromkreis.js';
import widerstand from './grund/widerstand.js';
import led from './grund/led.js';
import reihe from './grund/reihe.js';
import poti from './grund/poti.js';
import neben from './grund/neben.js';
import teiler from './grund/teiler.js';
import kondensator from './grund/kondensator.js';
import transistor from './grund/transistor.js';
import anfang from './anfang.js';
import ampel from './ampel.js';
import simon from './simon.js';
import radar from './radar.js';
import alarm from './alarm.js';
import lueftung from './lueftung.js';
import synth from './synth.js';
import lichter from './lichter.js';
import fahrwerk from './fahrwerk.js';
import { ANFANG, AMPEL } from './lektionen/arduino.js';
import { MERKSPIEL, LICHTLEISTE, SYNTH, RADAR, FAHRWERK, LUEFTUNG, ALARM } from './lektionen/projekte.js';

// Die Lektionen zu den Programmen stehen getrennt vom Code, hier kommen sie zusammen
for (const [t, L] of [[anfang, ANFANG], [ampel, AMPEL], [simon, MERKSPIEL], [lichter, LICHTLEISTE], [synth, SYNTH], [radar, RADAR], [fahrwerk, FAHRWERK], [lueftung, LUEFTUNG], [alarm, ALARM]]) t.kapitel.forEach((k, i) => Object.assign(k, L[i]));

export const TUTORIALS = [stromkreis, widerstand, led, reihe, poti, neben, teiler, kondensator, transistor, anfang, ampel, simon, lichter, synth, radar, fahrwerk, lueftung, alarm];
export const TEILE = [
  ['strom', 'Strom verstehen', 'Neun kleine Schaltungen mit einer Batterie. Jede erklärt genau eine Sache, und die nächste baut darauf auf.'],
  ['arduino', 'Arduino programmieren', 'Jetzt kommt ein kleiner Computer dazu. Du schreibst dein erstes Programm und verstehst jede Zeile davon.'],
  ['projekt', 'Eigene Projekte', 'Größere Aufbauten in mehreren Kapiteln. Such dir aus, was dir gefällt, die Reihenfolge ist egal.'],
];
export const tutorial = (id) => TUTORIALS.find((t) => t.id === id);
export const teilVon = (t) => t.teil || (t.grund ? 'arduino' : 'projekt');
// Alle Kapitel in der Reihenfolge des Kurses
export const LEKTIONEN = TUTORIALS.flatMap((t) => t.kapitel.map((k, kap) => ({ t, k, kap, adresse: `#/lernen/${t.id}/${kap + 1}` })));
