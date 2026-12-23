// Rechnet Pläne im Hintergrund durch, damit die Seite bedienbar bleibt
import { werte } from './pruefen.js';
onmessage = ({ data }) => { let e; try { e = werte(data.plan); } catch (x) { e = { ok: false, stufe: 'fertig', meldungen: [{ art: 'fehler', code: 'intern', wo: '', text: `Bei der Prüfung ist etwas schiefgegangen: ${x.message}` }] }; } postMessage({ id: data.id, e }); };
