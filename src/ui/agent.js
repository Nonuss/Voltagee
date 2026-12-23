// Agentenmodus: Auftrag für eine KI kopieren, ihren Plan prüfen und aufbauen. Dazu die Schnittstelle window.voltagee
import { app, open, toast, on } from './app.js';
import { icon } from './icons.js';
import { anleitung, auftrag, BEISPIEL } from '../agent/anleitung.js';
import { alsPlan } from '../agent/plan.js';
import { bericht } from '../agent/pruefen.js';
import { picture } from './library.js';
import { startGuide } from './guide.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let arbeiter, nr = 0, root, erg = null; const offen = new Map();
function rechne(plan) {
  if (!arbeiter) { arbeiter = new Worker(new URL('../agent/arbeiter.js', import.meta.url), { type: 'module' }); const ende = (e) => { for (const f of offen.values()) f(e); offen.clear(); }; arbeiter.onmessage = ({ data }) => { offen.get(data.id)?.(data.e); offen.delete(data.id); }; arbeiter.onerror = () => { arbeiter = null; ende({ ok: false, stufe: 'fertig', meldungen: [{ art: 'fehler', code: 'intern', wo: '', text: 'Die Prüfung ist abgebrochen.' }] }); }; }
  return new Promise((ja) => { const id = ++nr; offen.set(id, ja); arbeiter.postMessage({ id, plan: typeof plan === 'string' ? plan : JSON.stringify(plan) }); });
}
const lade = (e) => { open(structuredClone(e.c), e.titel || 'Aufbau der KI'); location.hash = '#/bauen'; };
const leer = () => !app.c.parts.some((p) => !['uno', 'board'].includes(p.type));

export const schnittstelle = {
  anleitung, beispiel: () => structuredClone(BEISPIEL), plan: () => alsPlan(app.c, app.title),
  pruefe: async (plan) => bericht(await rechne(plan)),
  baue: async (plan) => { const e = await rechne(plan); if (e.c) lade(e); return bericht(e); },
};

async function kopiere(text, ok) { try { await navigator.clipboard.writeText(text); } catch { const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); } toast(ok); }
const $ = (s) => root.querySelector(s);
const ZEICHEN = { fehler: 'warning-octagon', warnung: 'warning', hinweis: 'lightbulb' };
const ort = (m, P) => { const t = String(m.wo).match(/^(proben|verbindungen)\[(\d+)\]$/); return !t ? m.wo : t[1] === 'proben' ? P[+t[2]]?.was || `Probe ${+t[2] + 1}` : `Verbindung ${+t[2] + 1}`; };
function zeige() {
  const b = $('.aerg'); if (!erg) { b.innerHTML = ''; return; } const e = erg, gut = e.ok, P = e.proben || [];
  b.innerHTML = `<h2>${gut ? 'Der Plan funktioniert' : e.c ? 'Der Aufbau steht, aber es stimmt noch etwas nicht' : 'Der Plan lässt sich noch nicht aufbauen'}</h2>
  ${e.c ? `<div class="cp apic">${picture(e.c)}</div>` : ''}
  <div class="ia">${e.c ? `<button class="btn${gut ? ' pri' : ''}" data-g="lade">Auf die Werkbank legen</button><button class="btn" data-g="bau">Selbst nachbauen, mit Anleitung</button>` : ''}${gut ? '' : `<button class="btn pri" data-g="bericht">${icon('copy')}Meldungen für die KI kopieren</button>`}</div>
  ${e.meldungen.length ? `<ul class="amel">${e.meldungen.map((m) => `<li class="${esc(m.art)}">${icon(ZEICHEN[m.art] || 'info')}<div>${m.wo ? `<strong>${esc(ort(m, P))}</strong>` : ''}<p>${esc(m.text)}</p>${m.hilfe ? `<p>${esc(m.hilfe)}</p>` : ''}</div></li>`).join('')}</ul>` : ''}
  ${P.some((p) => p.was && !p.offen) ? `<h3>Ausprobiert</h3><ul class="amel">${P.filter((p) => p.was && !p.offen).map((p) => `<li class="${p.ok ? 'ja' : 'fehler'}">${icon(p.ok ? 'check' : 'x')}<div><p>${esc(p.was)}</p></div></li>`).join('')}</ul>` : ''}`;
}
async function los(text) {
  const k = $('[data-g=los]'); if (!text.trim()) { $('#aplan').focus(); toast('Füge zuerst den Plan der KI ein.'); return; }
  k.disabled = true; k.textContent = 'Wird durchgerechnet'; erg = null; zeige(); try { erg = await rechne(text); } finally { k.disabled = false; k.textContent = 'Prüfen'; } zeige(); $('.aerg').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
export function initAgent(r) {
  root = r; window.voltagee = schnittstelle;
  r.innerHTML = `<div class="ain"><header><h1>Agentenmodus</h1><p>Lass eine KI den Steckplan entwerfen. Voltagee legt die Teile aufs Brett, zieht die Kabel und probiert aus, ob alles funktioniert. Eine eigene KI ist hier nicht eingebaut, du nimmst deine, zum Beispiel Claude oder ChatGPT.</p></header>
  <section><h2>Auftrag an die KI</h2><label for="awunsch">Was soll sie bauen?</label><textarea id="awunsch" rows="3" placeholder="Zum Beispiel: eine Eieruhr mit Display, zwei Tasten und einem Ton am Ende"></textarea><label class="ack" hidden><input type="checkbox" id="amit"> Sie soll auf dem aufbauen, was gerade auf der Werkbank liegt</label><div class="ia"><button class="btn pri" data-g="auftrag">${icon('copy')}Auftrag kopieren</button><a class="btn" href="./agent.md" target="_blank" rel="noopener">Anleitung für KI ansehen</a></div><p>Im Auftrag stehen auch alle Bauteile und Regeln, die die KI dafür braucht. Füg ihn in deinen Chat ein.</p></section>
  <section><h2>Plan der KI</h2><label for="aplan">Antwort hier einfügen</label><textarea id="aplan" class="ajson" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="ia"><button class="btn pri" data-g="los">Prüfen</button><button class="btn" data-g="bsp">Beispiel einsetzen</button></div></section>
  <section class="aerg" aria-live="polite"></section>
  <section><h2>Für Agenten mit Browser oder Terminal</h2><p>Claude Code und ähnliche Agenten können alles selbst machen: Plan schreiben, prüfen, verbessern, aufbauen. Im Browser über <code>voltagee.pruefe(plan)</code> und <code>voltagee.baue(plan)</code> in der Konsole, im Terminal mit <code>node werkzeug/plan.mjs plan.json</code>. Wie das geht, steht in der <a href="./agent.md" target="_blank" rel="noopener">Anleitung für KI</a>.</p></section></div>`;
  r.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]')?.dataset.g; if (!g) return;
    if (g === 'auftrag') kopiere(auftrag($('#awunsch').value, $('#amit').checked && !leer() ? alsPlan(app.c, app.title) : null), 'Auftrag kopiert. Füg ihn in deinen Chat ein.');
    if (g === 'los') los($('#aplan').value); if (g === 'bsp') { $('#aplan').value = JSON.stringify(BEISPIEL, null, 1); los($('#aplan').value); }
    if (g === 'lade') lade(erg); if (g === 'bau') { const x = erg; startGuide({ id: 'agent', title: esc(x.titel || 'Aufbau der KI'), text: '', tryit: '', lex: [], make: () => ({ c: structuredClone(x.c), steps: x.steps }) }); }
    if (g === 'bericht') kopiere(`Voltagee hat den Plan geprüft. Verbessere ihn und gib wieder den ganzen Plan aus.\n\n${JSON.stringify(bericht(erg), null, 1)}`, 'Meldungen kopiert. Schick sie der KI.');
  });
  on('view', () => { if (app.view === 'agent') $('.ack').hidden = leer(); });
}
export function ausLink(text) { $('#aplan').value = text.slice(0, 200000); los($('#aplan').value); }
