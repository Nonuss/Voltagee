// Prüft einen Plan im Terminal:  node werkzeug/plan.mjs plan.json   (oder - für die Standardeingabe)
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { werte, bericht } from '../src/agent/pruefen.js';
import { ADRESSE } from '../src/agent/anleitung.js';

const f = process.argv[2]; if (!f) { console.error('Aufruf: node werkzeug/plan.mjs plan.json'); process.exit(2); }
const e = werte(readFileSync(f === '-' ? 0 : f, 'utf8')), r = bericht(e);
if (e.ok) r.link = `${ADRESSE}#a=${deflateRawSync(JSON.stringify({ ...e.c, title: e.titel })).toString('base64url')}`;
console.log(JSON.stringify(r, null, 2)); process.exitCode = e.ok ? 0 : 1;
