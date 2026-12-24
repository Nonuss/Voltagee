// Editor für Arduino-Code, serieller Monitor und Oszilloskop
import { app, on, emit, setCode, toast } from './app.js';
import { icon } from './icons.js';
import { DEFAULT_CODE } from '../core/build.js';
import { si } from '../parts/catalog.js';
import { UNO_PINS } from '../core/elements.js';
import { initSchritt, zusehen, laeuft, schrittText, tickSchritt } from './schritt.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const KW = /^(void|int|long|float|double|bool|boolean|char|byte|word|unsigned|signed|short|const|static|String|if|else|for|while|do|switch|case|default|break|continue|return|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5]|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|enum|Servo|LiquidCrystal_I2C)$/;
const FN = /^(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|delayMicroseconds|millis|micros|tone|noTone|map|constrain|random|randomSeed|abs|min|max|pow|sqrt|sin|cos|tan|round|pulseIn|setup|loop|Serial|begin|print|println|available|read|parseInt|write|attach|readString)$/;
export function highlight(src) {
  return src.replace(/(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b\d[\w.]*\b)|([A-Za-z_]\w*)|([\s\S])/gm, (m, c, s, p, n, w) => {
    const e = esc(m); if (c) return `<i class="c">${e}</i>`; if (s) return `<i class="s">${e}</i>`; if (p) return `<i class="p">${e}</i>`; if (n) return `<i class="n">${e}</i>`; if (w) return KW.test(w) ? `<i class="k">${e}</i>` : FN.test(w) ? `<i class="f">${e}</i>` : e; return e;
  });
}
let root, ta, pre, gut, msg, ser, serIn, tab = 'code', timer, scope;
export const drawer = { open: false };

function paint() {
  const v = ta.value; pre.innerHTML = highlight(v) + '\n'; const n = v.split('\n').length, err = app.codeError?.line || app.sim.uno.halted?.line;
  gut.innerHTML = Array.from({ length: n }, (_, i) => `<span${i + 1 === err ? ' class="err"' : ''}>${i + 1}</span>`).join('');
}
function status() {
  const has = app.c.parts.some((p) => p.type === 'uno'), e = app.codeError, h = app.sim.uno.halted; let t = '', cls = '';
  if (e) { t = `Zeile ${e.line}: ${e.msg}`; cls = 'bad'; } else if (h) { t = `Angehalten in Zeile ${h.line}: ${h.msg}`; cls = 'bad'; } else if (!has) t = 'Der Code läuft erst, wenn ein Arduino im Aufbau liegt.'; else if (!app.sim.unoEl?.on) t = 'Der Arduino hat keinen Strom.'; else t = laeuft() ? schrittText() : 'Läuft auf dem Arduino.';
  if (msg.__t !== t) { msg.__t = t; msg.textContent = t; msg.className = `cmsg ${cls}`; }
}
const run = () => { clearTimeout(timer); setCode(ta.value, true); paint(); status(); };
export function showTab(t, open = true) {
  tab = t; drawer.open = open; root.classList.toggle('open', open); document.documentElement.classList.toggle('drawer-open', open);
  root.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', open && b.dataset.tab === t)); root.querySelectorAll('.pane').forEach((p) => (p.hidden = p.dataset.pane !== t));
  root.querySelector('.fold').setAttribute('aria-expanded', open); if (t === 'code' && open) paint(); emit('drawer');
}
export function gotoLine(n) { showTab('code'); const ls = ta.value.split('\n'), a = ls.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(a, a + ls[n - 1]?.length || a); ta.scrollTop = (n - 4) * 20; }

export function initCode(r) {
  root = r;
  r.innerHTML = `<div class="dhead"><div role="tablist" class="tabs"><button role="tab" data-tab="code">${icon('code')}Code</button><button role="tab" data-tab="serial">${icon('terminal-window')}Serieller Monitor</button><button role="tab" data-tab="scope">${icon('wave-sine')}Oszilloskop</button></div><button class="fold ib" aria-label="Bereich auf- oder zuklappen">${icon('caret-down')}</button></div>
  <div class="pane" data-pane="code"><div class="ed"><div class="gut" aria-hidden="true"></div><div class="edin"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Arduino-Code"></textarea></div></div><div class="schr" hidden aria-live="polite"></div><div class="cfoot"><p class="cmsg" role="status"></p><div class="sbar" hidden></div><button class="btn sm" data-a="zusehen">${icon('eye')}Zeile für Zeile</button><button class="btn sm" data-a="reset">${icon('arrow-counter-clockwise')}Neu starten</button><button class="btn sm" data-a="copy" aria-label="Code kopieren" title="Code kopieren">${icon('copy')}<span>Kopieren</span></button><button class="btn sm" data-a="ino" aria-label="Als .ino sichern" title="Als .ino sichern">${icon('download-simple')}<span>Als .ino sichern</span></button></div></div>
  <div class="pane" data-pane="serial" hidden><pre class="ser" tabindex="0" aria-label="Ausgabe"></pre><form class="cfoot"><label class="vh" for="serin">Nachricht an den Arduino</label><input id="serin" autocomplete="off" placeholder="Nachricht an den Arduino"><button class="btn sm">Senden</button><button type="button" class="btn sm" data-a="clr">Leeren</button></form></div>
  <div class="pane" data-pane="scope" hidden><div class="scw"><canvas></canvas><div class="scc"><div class="chs"></div><label>Zeitfenster<select class="tb">${[[0.002, '2 ms'], [0.01, '10 ms'], [0.05, '50 ms'], [0.2, '200 ms'], [1, '1 s'], [5, '5 s'], [20, '20 s']].map(([v, l]) => `<option value="${v}"${v === 1 ? ' selected' : ''}>${l}</option>`).join('')}</select></label><button class="btn sm" data-a="probe">${icon('crosshair-simple')}Messspitze setzen</button></div></div></div>`;
  ta = r.querySelector('textarea'); pre = r.querySelector('.edin pre'); gut = r.querySelector('.gut'); msg = r.querySelector('.cmsg'); ser = r.querySelector('.ser'); serIn = r.querySelector('#serin');
  ta.addEventListener('input', () => { paint(); clearTimeout(timer); timer = setTimeout(run, 600); });
  ta.addEventListener('scroll', () => { pre.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`; gut.style.transform = `translateY(${-ta.scrollTop}px)`; });
  ta.addEventListener('keydown', (e) => {
    const { selectionStart: a, selectionEnd: b, value: v } = ta; const ins = (s) => { document.execCommand('insertText', false, s); };
    if (e.key === 'Tab' && !e.shiftKey && !ta.__esc) { e.preventDefault(); ins('  '); } else if (e.key === 'Escape') { ta.__esc = true; setTimeout(() => (ta.__esc = false), 2000); }
    else if (e.key === 'Enter' && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); const ln = v.slice(v.lastIndexOf('\n', a - 1) + 1, a), ind = ln.match(/^\s*/)[0]; if (v[a - 1] === '{' && v[b] === '}') { ins(`\n${ind}  \n${ind}`); ta.setSelectionRange(a + ind.length + 3, a + ind.length + 3); } else ins(`\n${ind}${v[a - 1] === '{' ? '  ' : ''}`); }
    else if (e.key === '{' && a === b) { e.preventDefault(); ins('{}'); ta.setSelectionRange(a + 1, a + 1); }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); run(); app.sim.resetUno(); }
    e.stopPropagation();
  });
  r.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => showTab(b.dataset.tab, !(drawer.open && tab === b.dataset.tab))));
  r.querySelector('.fold').onclick = () => showTab(tab, !drawer.open);
  r.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'reset') { run(); app.sim.resetUno(); toast('Das Programm startet neu.'); }
    if (a === 'zusehen') schrittStart();
    if (a === 'copy') { try { await navigator.clipboard.writeText(ta.value); toast('Code kopiert.'); } catch { ta.select(); document.execCommand('copy'); toast('Code kopiert.'); } }
    if (a === 'ino') { const u = URL.createObjectURL(new Blob([ta.value], { type: 'text/plain' })), l = Object.assign(document.createElement('a'), { href: u, download: 'voltagee.ino' }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
    if (a === 'clr') { app.sim.uno.serial = []; ser.textContent = ''; }
    if (a === 'probe') { scope.pick = !scope.pick; if (scope.pick) toast('Tippe auf ein Loch oder einen Pin im Aufbau.'); emit('pick', scope.pick); }
    if (a === 'unch') { scope.ch.splice(+e.target.closest('[data-i]').dataset.i, 1); chs(); }
  });
  r.querySelector('form').onsubmit = (e) => { e.preventDefault(); app.sim.uno.sendSerial(serIn.value + '\n'); serIn.value = ''; };
  scope = { cv: r.querySelector('.scw canvas'), ch: [], T: [], V: [[], [], []], win: 1 }; scope.auto = true; r.querySelector('.tb').onchange = (e) => { scope.auto = false; scope.win = +e.target.value; wipe(); };
  on('code open', () => { ta.value = app.c.code || DEFAULT_CODE; paint(); scope.ch = []; scope.auto = true; setWin(1); chs(); wipe(); }); on('circuit compiled', () => { paint(); status(); });
  ta.value = app.c.code || DEFAULT_CODE; paint(); showTab('code', false); chs();
  initSchritt({ pane: r.querySelector('[data-pane=code]'), edin: r.querySelector('.edin'), ta, highlight, status });
}
export function schrittStart() {
  if (app.codeError) return gotoLine(app.codeError.line); if (!app.sim.unoEl) return toast('Leg zuerst einen Arduino auf die Werkbank.');
  showTab('code'); zusehen(true);
}
// ---------- Oszilloskop ----------
const CC = ['#f5c451', '#6fd3ff', '#8ee28a'];
const wipe = () => { scope.skip = null; scope.T = []; scope.V = [[], [], []]; };
const WINS = [0.002, 0.01, 0.05, 0.2, 1, 5]; const setWin = (w) => { if (scope.win === w) return; scope.win = w; root.querySelector('.tb').value = w; wipe(); };
export const picking = () => scope?.pick;
export function probeAt(x, y, name) { if (scope.ch.length >= 3) scope.ch.shift(); scope.ch.push({ x, y, name: name.replace(/^Pin GND\d/, 'Pin GND') }); scope.pick = false; emit('pick', false); chs(); wipe(); showTab('scope'); }
function chs() { root.querySelector('.chs').innerHTML = scope.ch.length ? scope.ch.map((c, i) => `<div class="chr" data-i="${i}" style="--c:${CC[i]}"><span>${c.name}</span><b></b><button class="ib" data-a="unch" aria-label="Messspitze ${c.name} entfernen">${icon('x')}</button></div>`).join('') : '<p>Setz eine Messspitze auf ein Loch, dann zeichnet das Oszilloskop die Spannung gegen GND.</p>'; }
export function autoProbe() {
  if (scope.ch.length || !app.sim.unoEl) return; const p = app.sim.unoEl.part, u = app.sim.uno; let i = UNO_PINS.findIndex(([n], k) => /^D\d+$/.test(n) && app.sim.unoEl.used[k] && u.pins[+n.slice(1)]?.mode === 1); if (i < 0) i = UNO_PINS.findIndex(([n], k) => /^A\d$/.test(n) && app.sim.unoEl.used[k]); if (i < 0) return;
  scope.ch.push({ x: p.x + UNO_PINS[i][1], y: p.y + UNO_PINS[i][2], name: `Pin ${UNO_PINS[i][0].replace(/^D/, '')}` }); chs();
}
function sample(sim) { const { T, V, ch, win } = scope, t = sim.t, n = T.length; if (n && t < T[n - 1]) wipe(); const v = ch.map((c) => sim.volt(c.net));
  // Übersprungene Punkte merken: Vor einer langen Pause gehört der letzte Wert dazu, sonst werden Flanken schräg
  if (scope.T.length && t - scope.T.at(-1) < win / 1600) { scope.skip = [t, v]; return; }
  const put = (a, q) => { scope.T.push(a); q.forEach((x, i) => scope.V[i].push(x)); }; if (scope.skip && scope.skip[1].length === v.length) put(...scope.skip); scope.skip = null; put(t, v);
  if (scope.T.length > 9000) { scope.T.splice(0, 2400); scope.V.forEach((q) => q.splice(0, 2400)); } }
function drawScope() {
  const cv = scope.cv, W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#0b1211'; x.fillRect(0, 0, W, H); const { T, V, ch, win } = scope; let lo = 0, hi = 5; V.forEach((v, i) => { if (ch[i]) for (const q of v) { if (q > hi) hi = q; if (q < lo) lo = q; } }); const pad = (hi - lo) * 0.12; lo -= pad; hi += pad; const Y = (v) => H - ((v - lo) / (hi - lo)) * H, L = 44;
  x.font = '10.5px "Martian Mono Variable", monospace'; x.textBaseline = 'middle'; const st = hi - lo > 40 ? 10 : hi - lo > 16 ? 5 : hi - lo > 7 ? 2 : 1; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) { x.strokeStyle = v === 0 ? '#3b4d49' : '#1a2523'; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(W, Y(v)); x.stroke(); x.fillStyle = '#8fa39d'; x.fillText(`${v} V`.replace('-', '−'), 6, Y(v)); } for (let i = 1; i < 10; i++) { x.strokeStyle = '#1a2523'; x.beginPath(); x.moveTo(L + ((W - L) * i) / 10, 0); x.lineTo(L + ((W - L) * i) / 10, H); x.stroke(); }
  if (!T.length || !ch.length) return; let end = T.at(-1);
  // Auf eine steigende Flanke stellen, damit das Bild ruhig steht
  let a = 1e9, b = -1e9; for (const q of V[0]) { if (q < a) a = q; if (q > b) b = q; } const mid = (a + b) / 2; if (b - a > 0.2 && win <= 1) for (let i = T.length - 2; i > 1; i--) if (T[i] < end - win * 0.5 && V[0][i - 1] < mid && V[0][i] >= mid) { if (T[i] > win * 0.4) end = T[i] + win * 0.6; break; }
  let want = 0; const s0 = end - win; ch.forEach((c, i) => { x.strokeStyle = CC[i]; x.lineWidth = 1.8; x.lineJoin = 'round'; x.beginPath(); let f = 1; for (let k = 0; k < T.length; k++) { if (T[k] < s0 - win * 0.05 || T[k] > end) continue; const X = L + ((T[k] - s0) / win) * (W - L); f ? x.moveTo(Math.max(L, X), Y(V[i][k])) : x.lineTo(Math.max(L, X), Y(V[i][k])); f = 0; } x.stroke(); });
  root.querySelectorAll('.chr b').forEach((e, i) => { const v = V[i]; if (!v?.length) return; let lo2 = 1e9, hi2 = -1e9; for (const q of v) { if (q < lo2) lo2 = q; if (q > hi2) hi2 = q; } let fq = ''; const m2 = (lo2 + hi2) / 2; if (hi2 - lo2 > 0.2) { const up = []; for (let k = 1; k < v.length; k++) if (v[k - 1] < m2 && v[k] >= m2) up.push(T[k]); if (up.length > 2) { const f = (up.length - 1) / (up.at(-1) - up[0]); fq = si(f, 'Hz'); if (i === 0 && scope.auto && (win < 2 / f || win > 30 / f)) want = WINS.find((w) => w >= 2.5 / f) || 5; } } const nb = (s) => s.replace(' ', '\u00a0'), z = (q) => nb(si(Math.abs(q) < 1e-3 ? 0 : q, 'V').replace('-', '−')); fq = nb(fq); e.textContent = fq ? `${z(lo2)} bis ${z(hi2)}, ${fq}` : z(v.at(-1)); });
  if (want) setWin(want); else if (scope.auto && win < 1 && b - a < 0.2 && T.at(-1) - T[0] > win * 2.5) setWin(1);
}
let sn = -1, fr = 0;
export function tickCode(dt = 0) {
  tickSchritt(dt);
  const { sim } = app; for (const c of scope.ch) c.net = sim.nl?.netAt(c.x, c.y) ?? -1; sim.probe = drawer.open && tab === 'scope' && scope.ch.length ? sample : null; sim.probeDt = Math.max(scope.win / 200, 4e-5);
  if (!drawer.open) return; if ((++fr & 7) === 0) { status(); const l = sim.uno.halted?.line; if (l !== tickCode.l) { tickCode.l = l; paint(); } }
  if (tab === 'serial' && sn !== sim.uno.serialN) { sn = sim.uno.serialN; const end = ser.scrollHeight - ser.scrollTop - ser.clientHeight < 30; ser.textContent = sim.uno.serial.map((x) => x.s).join(''); if (end) ser.scrollTop = 1e9; }
  if (tab === 'serial' && !sim.uno.serial.length && !ser.textContent) ser.textContent = ''; if (tab === 'scope') { autoProbe(); drawScope(); }
}
