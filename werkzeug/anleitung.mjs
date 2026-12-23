// Schreibt public/agent.md und public/llms.txt aus dem Katalog neu:  npm run anleitung
import { writeFileSync } from 'node:fs';
import { anleitung, ADRESSE } from '../src/agent/anleitung.js';
const at = (f) => new URL(`../public/${f}`, import.meta.url);
writeFileSync(at('agent.md'), anleitung());
writeFileSync(at('llms.txt'), `# Voltagee\n\n> Werkbank für Schaltungen mit Arduino Uno und Steckbrett im Browser, mit echter Simulation. KI kann Schaltungen als JSON entwerfen und prüfen lassen.\n\n- [Anleitung für KI](${ADRESSE}agent.md): Plansprache, Bauteile, Regeln, Prüfung\n- [Agentenmodus](${ADRESSE}#/agent): Plan einfügen, prüfen und aufbauen\n`);
