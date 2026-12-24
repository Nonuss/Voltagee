// Zeichnungen der Bauteile als SVG. Maße in Pixel, 20 px = 2,54 mm
import { U, boardHoles, BOARD, ROWS, RAILS } from '../core/geom.js';
import { SHAPE, terminals, bodyCenter, isStand, leadCurve } from '../core/terminals.js';
import { UNO_PINS, ldrR, lcdBild } from '../core/elements.js';
import { EIGEN } from '../core/lcd.js';
import { si } from './catalog.js';

export const WIRE = { rot: '#d5382c', schwarz: '#2a2f31', gelb: '#e6b422', gruen: '#2f9a55', blau: '#2c6fc4', orange: '#e27a24', weiss: '#e9ece8', violett: '#7f57b3', braun: '#7d5537', grau: '#8c9594' };
const LEDC = { rot: ['#ff4a3a', '#e0271b'], orange: ['#ff9a3d', '#e87510'], gelb: ['#ffd84a', '#e0b010'], gruen: ['#4be37a', '#1fae52'], blau: ['#5aa2ff', '#1f62dd'], weiss: ['#ffffff', '#cfd9dd'] };
export const ledGlow = (c) => LEDC[c]?.[0] || LEDC.rot[0];
const r1 = (x) => Math.round(x * 100) / 100;
export const curveD = (q) => `M${r1(q[0][0] * U)} ${r1(q[0][1] * U)}C${q.slice(1).map((p) => `${r1(p[0] * U)} ${r1(p[1] * U)}`).join(' ')}`;

export const DEFS = `
<pattern id="hole" width="20" height="20" patternUnits="userSpaceOnUse" x="-10" y="-10"><rect x="6.2" y="6.2" width="7.6" height="7.6" rx="1.3" fill="#fff"/><rect x="6.2" y="6.2" width="7.6" height="7.6" rx="1.3" fill="#b9beb8"/><rect x="7" y="7.4" width="6" height="5.8" rx=".8" fill="#30332f"/><rect x="7" y="7.4" width="6" height="1.8" rx=".8" fill="#171917"/></pattern>
<linearGradient id="abs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbf8"/><stop offset="1" stop-color="#eceeea"/></linearGradient>
<linearGradient id="trench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6cac4"/><stop offset=".25" stop-color="#d9dcd7"/><stop offset="1" stop-color="#e6e8e3"/></linearGradient>
<linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#138089"/><stop offset="1" stop-color="#0b636c"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edef"/><stop offset=".45" stop-color="#b4bcc0"/><stop offset=".55" stop-color="#9ea7ab"/><stop offset="1" stop-color="#cdd3d6"/></linearGradient>
<linearGradient id="metalH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d969a"/><stop offset=".3" stop-color="#eef1f2"/><stop offset=".7" stop-color="#b8c0c4"/><stop offset="1" stop-color="#7f888c"/></linearGradient>
<linearGradient id="blk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4f51"/><stop offset=".2" stop-color="#2d3133"/><stop offset="1" stop-color="#1c1f20"/></linearGradient>
<linearGradient id="blkH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#202425"/><stop offset=".25" stop-color="#53595b"/><stop offset=".6" stop-color="#2a2e30"/><stop offset="1" stop-color="#141617"/></linearGradient>
<linearGradient id="resB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0dcb0"/><stop offset=".35" stop-color="#e2c78f"/><stop offset="1" stop-color="#a98a51"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
<linearGradient id="elkoG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c2c4c"/><stop offset=".28" stop-color="#4a6596"/><stop offset=".6" stop-color="#243a63"/><stop offset="1" stop-color="#131f37"/></linearGradient>
<linearGradient id="glassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#dfe9ec" stop-opacity=".45"/><stop offset="1" stop-color="#9fb0b6" stop-opacity=".6"/></linearGradient>
<linearGradient id="cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eba070"/><stop offset=".4" stop-color="#c96f38"/><stop offset="1" stop-color="#7d3d18"/></linearGradient>
<radialGradient id="knob" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#5a6164"/><stop offset=".6" stop-color="#2b3032"/><stop offset="1" stop-color="#17191a"/></radialGradient>
<radialGradient id="discG" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f3a857"/><stop offset="1" stop-color="#b9651c"/></radialGradient>
<radialGradient id="ntcG" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#4f5557"/><stop offset="1" stop-color="#1b1e1f"/></radialGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
${Object.entries(LEDC).map(([k, [a, b]]) => `<radialGradient id="glow-${k}"><stop offset="0" stop-color="${a}" stop-opacity=".95"/><stop offset=".3" stop-color="${a}" stop-opacity=".5"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient><linearGradient id="led-${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${b}"/><stop offset=".3" stop-color="${a}"/><stop offset=".75" stop-color="${b}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
<radialGradient id="glow-lamp"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc765" stop-opacity=".45"/><stop offset="1" stop-color="#ffb040" stop-opacity="0"/></radialGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#1b2a24" flood-opacity=".32"/></filter>`;

const txt = (x, y, s, size, fill = '#5b625e', extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;
const leg = (d) => `<path d="${d}" class="leg"/><path d="${d}" class="leg-hi"/>`;
const PLUG = (x, y, c) => `<rect x="${x - 3.6}" y="${y - 3.6}" width="7.2" height="7.2" rx="1.6" fill="${c}"/><rect x="${x - 3.6}" y="${y - 3.6}" width="7.2" height="2.6" rx="1.3" fill="#fff" opacity=".3"/>`;

function board(p) {
  const { cols, railStart, groups } = BOARD[p.props.size], w = cols * U + 32, x0 = -26;
  let s = `<rect class="body" x="${x0}" y="-27" width="${w}" height="${19 * U + 54}" rx="7" fill="url(#abs)" filter="url(#soft)"/>
  <rect x="${x0}" y="-27" width="${w}" height="${19 * U + 54}" rx="7" fill="none" stroke="#c9cdc7"/>
  <path d="M${x0 + 2} ${2.45 * U}H${x0 + w - 2}M${x0 + 2} ${16.55 * U}H${x0 + w - 2}" stroke="#d3d7d1" stroke-width="2"/><path d="M${x0 + 2} ${2.45 * U + 1.5}H${x0 + w - 2}M${x0 + 2} ${16.55 * U + 1.5}H${x0 + w - 2}" stroke="#fff"/>
  <rect x="${x0 + 1}" y="${9.05 * U - 1}" width="${w - 2}" height="${0.92 * U + 2}" fill="url(#trench)"/><path d="M${x0 + 1} ${9.05 * U - 1}H${x0 + w - 1}" stroke="#aeb3ac"/>`;
  s = s.replace(`y="${9.05 * U - 1}" width="${w - 2}" height="${0.92 * U + 2}"`, `y="${9 * U}" width="${w - 2}" height="${U}"`).replace(`M${x0 + 1} ${9.05 * U - 1}H`, `M${x0 + 1} ${9 * U}H`);
  const rx = railStart * U - 8, rw = (groups * 6 - 2) * U + 16;
  for (const y of [0, 18]) s += `<path d="M${rx} ${(y - 0.62) * U}h${rw}" stroke="#2f62b8" stroke-width="2"/><path d="M${rx} ${(y + 1.62) * U}h${rw}" stroke="#cf3a2f" stroke-width="2"/>`;
  for (let g = 0; g < groups; g++) for (const y of [0, 18]) s += `<rect x="${(railStart + g * 6) * U - 10}" y="${y * U - 10}" width="100" height="40" fill="url(#hole)"/>`;
  s += `<rect x="-10" y="${4 * U - 10}" width="${cols * U}" height="100" fill="url(#hole)"/><rect x="-10" y="${11 * U - 10}" width="${cols * U}" height="100" fill="url(#hole)"/>`;
  const xe = (cols - 1) * U;
  for (const [n, y] of Object.entries(RAILS)) { const c = n[0] === '+' ? '#cf3a2f' : '#2f62b8'; for (const x of [Math.min(rx, 0) - 9, Math.max(rx + rw, xe) + 7]) s += txt(x, y * U + 4.5, n[0] === '+' ? '+' : '−', 13, c, 'font-weight="600"'); }
  for (const [n, y] of Object.entries(ROWS)) s += txt(-17, y * U + 3.5, n, 10) + txt(xe + 15.5, y * U + 3.5, n, 10);
  for (let c = 1; c <= cols; c++) if (c === 1 || c % 5 === 0) s += txt((c - 1) * U, 3.25 * U, c, 8.5) + txt((c - 1) * U, 16.05 * U, c, 8.5);
  return s;
}

const header = (x, y, n, w = 20) => `<rect x="${x - 10}" y="${y - 10}" width="${n * w}" height="20" rx="1.5" fill="url(#blk)"/>` + Array.from({ length: n }, (_, i) => `<rect x="${x + i * w - 4}" y="${y - 4}" width="8" height="8" rx="1" fill="#0c0e0e"/><path d="M${x + i * w - 4} ${y + 4.5}h8" stroke="#6b7375" stroke-width=".8"/>`).join('');
function uno() {
  const W = 540, H = 420;
  let s = `<path class="body" d="M6 0H505L519 14V52L540 73V336L519 357V408L507 420H6Q0 420 0 414V6Q0 0 6 0Z" fill="url(#pcb)" filter="url(#soft)"/>
  <path d="M6 0H505L519 14V52L540 73V336L519 357V408L507 420H6Q0 420 0 414V6Q0 0 6 0Z" fill="none" stroke="#0a5058"/>
  <g fill="none" stroke="#1b939c" stroke-width="2" opacity=".75"><path d="M230 34V70L290 130V210M250 34V64L310 124V205M270 34V58L330 118V205M290 34V52L350 112V205M310 34V56L366 112V205M362 34V80L400 118V205M382 34V80L420 118V205M402 34V210M422 34V80L440 98V205M442 34V80L460 98V205M462 34V80L478 96V205M482 34V90L492 100V205M400 386V340M420 386V340M440 386V340M460 386V340M480 386V340M500 386V340M300 386V330L250 280V210M320 386V320"/></g>`;
  for (const [x, y] of [[111, 400], [517, 340], [519, 60], [122, 22]]) s += `<circle cx="${x}" cy="${y}" r="13" fill="#d8dedd"/><circle cx="${x}" cy="${y}" r="10.5" fill="var(--mat)"/>`;
  // USB und Netzbuchse
  s += `<rect x="-50" y="62" width="126" height="96" rx="3" fill="url(#metal)" stroke="#7d868a"/><rect x="-50" y="66" width="8" height="88" fill="#8a9397"/><path d="M-20 82h70M-20 138h70" stroke="#96a0a4" stroke-width="3"/>
  <g class="usb"><rect x="-150" y="74" width="106" height="72" rx="6" fill="#23282a"/><rect x="-150" y="74" width="106" height="20" rx="6" fill="#3b4245"/><path d="M-150 110H-400" stroke="#23282a" stroke-width="22" stroke-linecap="round"/><path d="M-150 105H-400" stroke="#3b4245" stroke-width="4"/></g>
  <rect x="-14" y="314" width="106" height="72" rx="4" fill="url(#blk)"/><rect x="64" y="314" width="28" height="72" fill="#2b2f31"/>
  <rect x="98" y="186" width="54" height="54" rx="2" fill="#26292a" transform="rotate(45 125 213)"/>${txt(125, 216, '16U2', 9, '#8f9899')}
  <rect x="92" y="262" width="20" height="54" rx="10" fill="url(#metal)" stroke="#8b9498"/>
  <circle cx="146" cy="352" r="18" fill="#c9d0d3"/><path d="M130 344a18 18 0 0 1 32 0z" fill="#262a2b"/><circle cx="190" cy="352" r="18" fill="#c9d0d3"/><path d="M174 344a18 18 0 0 1 32 0z" fill="#262a2b"/>
  <rect x="112" y="68" width="34" height="34" rx="3" fill="url(#metal)"/><g class="reset" role="button"><circle cx="129" cy="85" r="10.5" fill="#c33a2c"/><circle cx="126" cy="82" r="5" fill="#fff" opacity=".22"/></g>${txt(129, 118, 'RESET', 9, '#dff1f0')}`;
  // ATmega328P im Sockel
  s += `<rect x="262" y="262" width="236" height="66" rx="3" fill="url(#blk)"/><path d="M262 285a10 10 0 0 1 0 20" fill="#111"/>`;
  for (let i = 0; i < 14; i++) s += `<rect x="${268 + i * 16.4}" y="255" width="9" height="9" fill="url(#metalH)"/><rect x="${268 + i * 16.4}" y="326" width="9" height="9" fill="url(#metalH)"/>`;
  s += txt(382, 300, 'ATMEGA328P', 13, '#aab3b4', 'letter-spacing="1"');
  s += `<rect x="506" y="196" width="26" height="60" rx="2" fill="#17191a"/>${[0, 1, 2].map((i) => `<circle cx="513" cy="${208 + i * 18}" r="3" fill="#d6b458"/><circle cx="526" cy="${208 + i * 18}" r="3" fill="#d6b458"/>`).join('')}`;
  s += header(148, 20, 10) + header(360, 20, 8) + header(220, 400, 8) + header(400, 400, 6);
  for (const [n, x, y] of UNO_PINS) {
    if (n === 'NC') continue;
    const l = n.replace('GND2', 'GND').replace('GND3', 'GND').replace(/^D/, ''), pwm = [3, 5, 6, 9, 10, 11].includes(+l) && y < 5;
    s += `<text transform="translate(${x * U + 3.5} ${y < 5 ? 36 : 384}) rotate(-90)" font-size="9.5" fill="#eaf6f5" text-anchor="${y < 5 ? 'end' : 'start'}">${pwm ? '~' : ''}${l}</text>`;
  }
  s += txt(430, 84, 'DIGITAL (PWM ~)', 10, '#eaf6f5') + txt(290, 356, 'POWER', 10, '#eaf6f5') + txt(450, 356, 'ANALOG IN', 10, '#eaf6f5');
  s += txt(330, 176, 'UNO', 44, '#f2fbfa', 'font-weight="800" letter-spacing="3"') + txt(452, 176, 'R3', 18, '#bfe2e1');
  s += `<g transform="translate(190 118)"><rect width="16" height="9" rx="1.5" fill="#efe7c4"/><rect class="led-l" width="16" height="9" rx="1.5" fill="#ffb02e" opacity="0"/>${txt(-8, 8, 'L', 10, '#eaf6f5')}</g>
  <g transform="translate(190 140)"><rect width="16" height="9" rx="1.5" fill="#efe7c4"/><rect class="led-tx" width="16" height="9" rx="1.5" fill="#ffd34d" opacity="0"/>${txt(-12, 8, 'TX', 10, '#eaf6f5')}</g>
  <g transform="translate(500 150)"><rect width="16" height="9" rx="1.5" fill="#dcecd6"/><rect class="led-on" width="16" height="9" rx="1.5" fill="#57f08a" opacity="0"/>${txt(-14, 8, 'ON', 10, '#eaf6f5')}</g><circle class="glow-l" cx="198" cy="122" r="26" fill="url(#glow-orange)" opacity="0"/>`;
  void W; void H;
  return s;
}

const BAND = ['#1c1c1c', '#7a4320', '#cf2e22', '#ec7a1c', '#f0cf28', '#2f9145', '#2b5fc0', '#7d4aa8', '#8a8f91', '#f5f5f2'];
export function bands(r) {
  let e = Math.floor(Math.log10(r) + 1e-9) - 1, m = Math.round(r / 10 ** e);
  if (m >= 100) { m /= 10; e++; }
  const mult = e >= 0 ? BAND[e] : e === -1 ? '#c9a13b' : '#c3c9cb';
  return [BAND[Math.floor(m / 10)], BAND[m % 10], mult, '#c9a13b'];
}
const lying = {
  resistor: (p) => `<path d="M-26 -5.5Q-26 -9.5-21 -9.5Q-17 -9.5-14 -7.4H14Q17 -9.5 21 -9.5Q26 -9.5 26 -5.5V5.5Q26 9.5 21 9.5Q17 9.5 14 7.4H-14Q-17 9.5-21 9.5Q-26 9.5-26 5.5Z" fill="url(#resB)" class="body"/>${bands(p.props.r).map((c, i) => `<rect x="${[-20.5, -9, 0, 15.5][i]}" y="${i % 3 ? -7.4 : -9.4}" width="4.6" height="${i % 3 ? 14.8 : 18.8}" fill="${c}"/>`).join('')}<path d="M-26 -5.5Q-26 -9.5-21 -9.5Q-17 -9.5-14 -7.4H14Q17 -9.5 21 -9.5Q26 -9.5 26 -5.5V5.5Q26 9.5 21 9.5Q17 9.5 14 7.4H-14Q-17 9.5-21 9.5Q-26 9.5-26 5.5Z" fill="url(#shade)" opacity=".7"/>`,
  diode: (p) => (p.props.model === '1N4148' ? `<rect class="body" x="-16" y="-7" width="32" height="14" rx="5" fill="#e0833c"/><rect x="7" y="-7" width="5" height="14" fill="#1d1f20"/><rect x="-16" y="-7" width="32" height="14" rx="5" fill="url(#shade)"/>` : `<rect class="body" x="-21" y="-10" width="42" height="20" rx="2" fill="#2a2d2f"/><rect x="11" y="-10" width="6" height="20" fill="#dfe4e5"/><rect x="-21" y="-10" width="42" height="20" rx="2" fill="url(#shade)" opacity=".7"/>${txt(-5, 3, p.props.model, 6.6, '#cfd6d7')}`),
  zener: (p) => `<rect class="body" x="-16" y="-7" width="32" height="14" rx="5" fill="#d9603a"/><rect x="7" y="-7" width="5" height="14" fill="#1d1f20"/><rect x="-16" y="-7" width="32" height="14" rx="5" fill="url(#shade)"/>${txt(-3, 3, String(p.props.vz).replace('.', 'V'), 7, '#fff')}`,
  coil: () => `<rect class="body" x="-30" y="-12" width="60" height="24" rx="3" fill="#3b4143"/>${Array.from({ length: 11 }, (_, i) => `<rect x="${-25 + i * 4.6}" y="-14.5" width="4.4" height="29" rx="2.2" fill="url(#cu)"/>`).join('')}<rect x="-33" y="-15" width="7" height="30" rx="2" fill="url(#blk)"/><rect x="26" y="-15" width="7" height="30" rx="2" fill="url(#blk)"/>`,
  fuse: () => `<path class="wire-in" d="M-46 0Q-20 -3 0 0T46 0" stroke="#8a9296" stroke-width="1.6" fill="none"/><path class="wire-out" d="M-46 0Q-26 -3-14 3M46 0Q26 3 12 -4" stroke="#5a6063" stroke-width="1.6" fill="none" opacity="0"/><rect class="body" x="-48" y="-10.5" width="96" height="21" rx="4" fill="url(#glassG)" stroke="#a9b8bd" stroke-width=".8"/><rect x="-52" y="-12" width="18" height="24" rx="2.5" fill="url(#metal)"/><rect x="34" y="-12" width="18" height="24" rx="2.5" fill="url(#metal)"/>`,
  reed: () => `<g class="mag" opacity="0"><rect x="-34" y="-46" width="34" height="19" rx="2" fill="#c33a2c"/><rect y="-46" width="34" height="19" rx="2" fill="#2f62b8"/><rect x="-34" y="-46" width="68" height="19" rx="2" fill="url(#shade)" opacity=".5"/></g><rect class="body" x="-42" y="-9.5" width="84" height="19" rx="8" fill="url(#glassG)" stroke="#a9b8bd" stroke-width=".8"/><path d="M44 3H-10" stroke="#4d5659" stroke-width="3" fill="none"/><path class="za" d="M-44 -3Q-20 -3 12 -5.5" stroke="#4d5659" stroke-width="3" fill="none"/><path d="M-36 -5h22" stroke="#fff" stroke-width="1.5" opacity=".7"/>`,
  buzzer: () => `<circle class="body" r="31" fill="url(#knob)" filter="url(#soft)"/><circle r="25" fill="none" stroke="#454c4e"/><circle r="6" fill="#0b0c0c"/>${txt(-20, 4, '+', 14, '#dfe5e5')}<g class="waves" opacity="0" fill="none" stroke="#b4501f" stroke-width="2.4"><path d="M40 -16a40 40 0 0 1 0 32M50 -22a54 54 0 0 1 0 44"/></g>`,
  piezo: () => `<circle class="body" r="28" fill="#d3b253" filter="url(#soft)"/><circle r="20" fill="#eceee9"/><circle r="20" fill="none" stroke="#b9bfb8"/><g class="waves" opacity="0" fill="none" stroke="#b4501f" stroke-width="2.4"><path d="M37 -16a40 40 0 0 1 0 32M47 -22a54 54 0 0 1 0 44"/></g>`,
};
const HALF = { resistor: 26, diode: 21, zener: 16, coil: 33, fuse: 52, reed: 42, buzzer: 0, piezo: 0 };

function ledBody(c) {
  return `<circle class="glow" r="92" cy="-6" fill="url(#glow-${c})" opacity="0" pointer-events="none"/>
  <path class="body" d="M-17 20V-6A17 17 0 0 1 17 -6V20Z" fill="url(#led-${c})" opacity=".9"/><path d="M-20.5 20h41v5.5q0 1.5-1.5 1.5h-38q-1.5 0-1.5-1.5z" fill="url(#led-${c})"/><path d="M16 20h4.5v7h-4.5z" fill="#fff" opacity=".35"/>
  <path d="M-6 20V4H-9V-2H-1V20M7 20V-4L1 2" stroke="#7d868a" stroke-width="2.4" fill="none" opacity=".55"/>
  <path class="core" d="M-17 20V-6A17 17 0 0 1 17 -6V20Z" fill="${c === 'weiss' ? '#fff' : LEDC[c][0]}" opacity="0"/><ellipse class="hot" cx="0" cy="-3" rx="9" ry="11" fill="#fff" opacity="0"/>
  <path d="M-11 14V-6A11 11 0 0 1 -5 -15" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".6"/>`;
}
const stand = {
  led: (p) => ledBody(p.props.color),
  elko: (p) => `<path class="body" d="M-19 -36Q-19 -41 0 -41T19 -36V28Q19 33 0 33T-19 28Z" fill="url(#elkoG)" filter="url(#soft)"/><path d="M9 -39.5Q19 -38.5 19 -36V28Q19 31 9 32Z" fill="#cfd8df"/>${[-24, -8, 8, 22].map((y) => `<path d="M11.5 ${y}h5" stroke="#1c2c4c" stroke-width="2.4"/>`).join('')}<ellipse cy="-36" rx="19" ry="5" fill="#aeb9bf"/><path d="M-8 -36h16M0 -39.5v7" stroke="#7d8a90"/><text transform="translate(-5 27) rotate(-90)" font-size="10" fill="#e8eef4">${si(p.props.c, 'F')} ${String(p.props.vmax).replace('.', ',')} V</text>`,
  kerko: (p) => `<ellipse class="body" cy="0" rx="16" ry="14.5" fill="url(#discG)"/>${txt(0, 4, ceramicCode(p.props.c), 9.5, '#4b2405', 'font-weight="600"')}`,
  ldr: () => `<ellipse class="body" rx="17.5" ry="16" fill="#e9dcc0" stroke="#b9a67c"/><path d="M-12 -8h22v4h-20v4h20v4h-20v4h22" fill="none" stroke="#b0402a" stroke-width="2.6"/><ellipse class="light" rx="17.5" ry="16" fill="#fff6c8" opacity="0"/><ellipse rx="17.5" ry="16" fill="url(#glassG)" opacity=".35"/>`,
  ntc: () => `<circle class="body" r="12.5" fill="url(#ntcG)"/><circle class="warm" r="12.5" fill="#e4502b" opacity="0"/>${txt(0, 3.5, '103', 9, '#d5dbdc')}`,
};
export const ceramicCode = (c) => { const pf = Math.round(c * 1e12); if (pf < 100) return String(pf); const e = Math.floor(Math.log10(pf)) - 1; return `${Math.round(pf / 10 ** e)}${e}`; };

const to92 = (t) => `<path class="body" d="M-26 24V-8A26 26 0 0 1 26 -8V24Z" fill="#17191a"/><path class="body2" d="M-26 24V-6Q-26 -16 -18 -20H18Q26 -16 26 -6V24Z" fill="url(#blk)"/>${txt(0, 4, t, t.length > 6 ? 9 : 10.5, '#cdd5d6')}`;
const fixed = {
  npn: (p) => `<g transform="translate(20 -34)">${to92(p.props.model)}</g>`,
  pnp: (p) => `<g transform="translate(20 -34)">${to92(p.props.model)}</g>`,
  tmp36: () => `<g transform="translate(20 -34)">${to92('TMP36')}<circle class="warm" cy="-10" r="4" fill="#e4502b" opacity="0"/></g>`,
  mosfet: () => `<g transform="translate(20 -64)"><rect x="-39" y="-66" width="78" height="40" rx="2" fill="url(#metal)"/><circle cy="-48" r="10" fill="var(--mat)" stroke="#8a9397"/><rect class="body" x="-39" y="-32" width="78" height="72" rx="3" fill="url(#blk)"/>${txt(0, -4, 'IRLZ44N', 13, '#cdd5d6')}${txt(-20, 33, 'G', 9, '#8f999b') + txt(0, 33, 'D', 9, '#8f999b') + txt(20, 33, 'S', 9, '#8f999b')}</g>`,
  rgb: () => `<g transform="translate(30 -52)"><circle class="glow g0" r="96" fill="url(#glow-rot)" opacity="0"/><circle class="glow g2" r="96" fill="url(#glow-gruen)" opacity="0"/><circle class="glow g3" r="96" fill="url(#glow-blau)" opacity="0"/><path class="body" d="M-17 20V-6A17 17 0 0 1 17 -6V20Z" fill="#f2f5f4" opacity=".88" stroke="#c4cccb"/><path d="M-20.5 20h41v7h-41z" fill="#dfe4e2"/><path class="core" d="M-17 20V-6A17 17 0 0 1 17 -6V20Z" fill="#000" opacity="0"/><path d="M-9 20V6M-3 20V0M3 20V6M9 20V6" stroke="#98a2a5" stroke-width="2"/><path d="M-11 14V-6A11 11 0 0 1 -5 -15" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".8"/></g>`,
  pot: (p) => `<g transform="translate(40 -24)"><rect class="body" x="-52" y="-52" width="104" height="80" rx="6" fill="#3d5f8f" filter="url(#soft)"/><rect x="-52" y="-52" width="104" height="80" rx="6" fill="url(#shade)" opacity=".4"/><circle cy="-12" r="35" fill="url(#metal)" stroke="#848d91"/><g class="knob" transform="translate(0 -12) rotate(${-135 + p.props.pos * 270})"><circle r="27" fill="url(#knob)"/><path d="M0 -25V-9" stroke="#f3f6f5" stroke-width="4" stroke-linecap="round"/></g></g>`,
  button: () => `<g transform="translate(20 30)"><rect class="body" x="-31" y="-31" width="62" height="62" rx="4" fill="#303537" filter="url(#soft)"/><rect x="-29" y="-29" width="58" height="58" rx="3" fill="url(#metal)"/>${[[-22, -22], [22, -22], [-22, 22], [22, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#33393b"/>`).join('')}<g class="cap"><circle r="17.5" fill="#1b1e1f"/><circle class="capt" r="16.5" cy="-2" fill="#c1442c"/><ellipse cx="-4" cy="-8" rx="8" ry="4.6" fill="#fff" opacity=".25"/></g><circle class="held" r="23" fill="none" stroke="#f5c451" stroke-width="5" opacity="0"/></g>`,
  slide: (p) => `<g transform="translate(20 -4)"><rect class="body" x="-45" y="-21" width="90" height="34" rx="3" fill="url(#metal)" stroke="#838c90" filter="url(#soft)"/><rect x="-26" y="-14" width="52" height="16" rx="2" fill="#17191a"/><rect class="knob" x="${p.props.on ? 2 : -24}" y="-17" width="22" height="22" rx="2.5" fill="url(#blk)" stroke="#5c6466"/></g>`,
  hc595: () => dip16('SN74HC595N'), l293d: () => dip16('L293D'),
  ne555: () => `<rect class="body" x="-14" y="3" width="88" height="54" rx="3" fill="url(#blk)" filter="url(#soft)"/><path d="M-14 22a8 8 0 0 1 0 16" fill="#0f1111"/><circle cx="-4" cy="48" r="3" fill="#565e60"/>${txt(32, 35, 'NE555P', 13, '#cfd7d8')}`,
  seg7: () => { const X = 40, Y = 60; const seg = { a: 'M22 14H58L52 21H28Z', b: 'M60 16V56L56 60L52 55V23Z', c: 'M60 64V104L52 97V65L56 60Z', d: 'M22 106H58L52 99H28Z', e: 'M20 64V104L28 97V65L24 60Z', f: 'M20 16V56L24 60L28 55V23Z', g: 'M26 60L30 56H50L54 60L50 64H30Z' }; return `<rect class="body" x="-16" y="-12" width="112" height="144" rx="3" fill="#24282a" filter="url(#soft)"/><g transform="translate(${X - 40} 0) skewX(-6) translate(8 0)">${Object.entries(seg).map(([k, d]) => `<path class="s s-${k}" d="${d}" fill="#4a4f4f"/>`).join('')}<circle class="s s-dp" cx="71" cy="103" r="5" fill="#4a4f4f"/></g>${void Y || ''}`; },
  relay: () => `<g transform="translate(40 -66)"><rect class="body" x="-62" y="-66" width="124" height="118" rx="4" fill="#1d5a3a" filter="url(#soft)"/><rect x="-50" y="-58" width="100" height="78" rx="4" fill="#2f6fc4"/><rect x="-50" y="-58" width="100" height="78" rx="4" fill="url(#shade)" opacity=".35"/>${txt(0, -38, 'RELAIS 5 V', 11, '#eaf2ff', 'font-weight="600"')}<g transform="translate(0 -4)" stroke="#eaf2ff" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M-36 -12h14v20h-14z"/><path d="M-22 -2H-8" stroke-dasharray="2 4"/><path d="M34 -2H22M10 -14h-2M10 10h-2"/><path class="arm" d="M22 -2L9 10"/></g>${['S1', 'S2', 'COM', 'NO', 'NC'].map((t, i) => txt(-40 + i * 20, 40, t, 8.5, '#e5f0ea')).join('')}</g>`,
  sonar: () => `<g transform="translate(30 -72)"><rect class="body" x="-177" y="-64" width="354" height="128" rx="5" fill="#1f5f9c" filter="url(#soft)"/>${[-104, 104].map((x) => `<circle cx="${x}" cy="-4" r="62" fill="url(#metalH)"/><circle cx="${x}" cy="-4" r="53" fill="#22272a"/><circle cx="${x}" cy="-4" r="50" fill="url(#mesh)"/><circle cx="${x}" cy="-4" r="50" fill="none" stroke="#5e676b"/>`).join('')}<rect x="-26" y="-54" width="52" height="16" rx="8" fill="url(#metal)"/>${txt(0, 6, 'HC-SR04', 12, '#e9f3ff')}${['VCC', 'TRIG', 'ECHO', 'GND'].map((t, i) => txt(-30 + i * 20, 57, t, 7, '#e9f3ff')).join('')}</g>`,
  lcd: () => `<g transform="translate(30 -112)"><rect class="body" x="-316" y="-96" width="632" height="196" rx="5" fill="#1f6b4a" filter="url(#soft)"/><rect x="-280" y="-66" width="560" height="132" rx="4" fill="#1c2022"/><rect class="glass" x="-262" y="-50" width="524" height="100" rx="3" fill="#7f8f3e"/><g class="chars" font-family="Martian Mono Variable, monospace" font-size="27" fill="#1d2a12"><text class="l0" x="${LCDX}" y="-10" text-anchor="middle"></text><text class="l1" x="${LCDX}" y="33" text-anchor="middle"></text></g><path class="cg" fill="#1d2a12"/><path class="mk" fill="#1d2a12" opacity="0"/>${['GND', 'VCC', 'SDA', 'SCL'].map((t, i) => txt(-30 + i * 20, 92, t, 7.5, '#eaf5ef')).join('')}</g>`,
  trafo: (p) => { const n1 = 9, n2 = Math.max(3, Math.min(14, Math.round(9 * p.props.ratio))); const coil = (x, n) => Array.from({ length: n }, (_, i) => `<rect x="${x - 17}" y="${40 - (n * 6) / 2 + i * 6}" width="34" height="5.6" rx="2.8" fill="url(#cu)"/>`).join(''); return `<rect class="body" x="16" y="-22" width="88" height="124" rx="3" fill="#6d777b" filter="url(#soft)"/><path d="M20 -22v124M24 -22v124M96 -22v124M100 -22v124" stroke="#59646a"/><rect x="42" y="4" width="36" height="72" fill="var(--mat)"/>${coil(29, n1)}${coil(91, n2)}`; },
};
function dip16(name) { return `<rect class="body" x="-14" y="3" width="168" height="54" rx="3" fill="url(#blk)" filter="url(#soft)"/><path d="M-14 22a8 8 0 0 1 0 16" fill="#0f1111"/><circle cx="-4" cy="48" r="3" fill="#565e60"/>${txt(72, 35, name, 14, '#cfd7d8')}`; }
const LCDX = Array.from({ length: 16 }, (_, i) => r1(-234.4 + 31.25 * i)).join(' ');
// Eigene Zeichen des Displays, Punkt für Punkt: 5 mal 8 je Platz
const PUNKTE = (i, r, reihen) => reihen.map((b, y) => [16, 8, 4, 2, 1].map((m, x) => (b & m ? `M${r1(-243.4 + 31.25 * i + x * 3.6)} ${r1((r ? 33 : -10) - 22.4 + y * 3.2)}h3.3v2.9h-3.3z` : '')).join('')).join('');
const FIXED_LEGS = { npn: 13, pnp: 13, tmp36: 13, rgb: 26, mosfet: 26, relay: 16, sonar: 14, lcd: 14, pot: 12, slide: 8 };

const leads = {
  battery: (p) => (p.props.v === 9 ? `<rect class="body" x="-60" y="-92" width="120" height="196" rx="7" fill="#24292b" filter="url(#soft)"/><path d="M-60 -20H60V97Q60 104 53 104H-53Q-60 104-60 97Z" fill="#c8622f"/><rect x="-60" y="-92" width="120" height="196" rx="7" fill="url(#cyl)"/>${txt(0, 48, '9 V', 38, '#fff6ef', 'font-weight="800"')}${txt(-30, -50, '+', 28, '#f0f3f2', 'font-weight="700"') + txt(30, -50, '−', 28, '#f0f3f2', 'font-weight="700"')}<rect x="-52" y="-108" width="104" height="18" rx="4" fill="#17191a"/>`
    : p.props.ri > 10 ? `<rect class="body" x="-60" y="-70" width="120" height="140" rx="8" fill="#23282a" filter="url(#soft)"/><circle r="52" fill="url(#metal)" stroke="#869094"/><circle r="45" fill="none" stroke="#aab3b7"/>${txt(0, -8, '+', 30, '#5b6468')}${txt(0, 20, 'CR2032', 14, '#5b6468')}${txt(0, 36, '3 V', 13, '#5b6468')}<rect x="-40" y="-108" width="80" height="40" rx="4" fill="#23282a"/>`
      : (() => { const n = Math.round(p.props.v / 1.5), w = n * 30, h = 186; return `<rect class="body" x="${-w / 2 - 6}" y="-100" width="${w + 12}" height="${h + 14}" rx="6" fill="#1b1e1f" filter="url(#soft)"/>${Array.from({ length: n }, (_, i) => { const f = i % 2; return `<g transform="translate(${-w / 2 + 15 + i * 30} ${-93 + h / 2}) ${f ? 'rotate(180)' : ''}"><rect x="-5" y="${-h / 2}" width="10" height="7" rx="2" fill="url(#metalH)"/><rect x="-13" y="${-h / 2 + 6}" width="26" height="${h - 8}" rx="3" fill="#2b3133"/><rect x="-13" y="${-h / 2 + 6}" width="26" height="46" rx="3" fill="#c8622f"/><rect x="-13" y="${-h / 2 + 6}" width="26" height="${h - 8}" rx="3" fill="url(#cyl)"/>${txt(0, -h / 2 + 30, '+', 16, '#fff')}<text transform="rotate(90)" x="22" y="4" font-size="13" text-anchor="middle" fill="#e6ebea">1,5 V AA</text></g>`; }).join('')}<rect x="-40" y="-110" width="80" height="14" rx="3" fill="#1b1e1f"/>`; })()),
  lab: (p) => bench('NETZGERÄT', `<text class="d1" x="-52" y="-22" font-size="25" text-anchor="middle" fill="#7df0a0" font-family="Martian Mono Variable, monospace"></text><text class="d2" x="-52" y="4" font-size="17" text-anchor="middle" fill="#ffc266" font-family="Martian Mono Variable, monospace"></text>`, p),
  ac: (p) => bench('WECHSELSPANNUNG', `<path class="scr" d="" fill="none" stroke="#7df0a0" stroke-width="2.4"/><circle class="dot" r="4" fill="#fff"/>`, p),
  motor: () => `<g filter="url(#soft)"><rect class="body" x="-40" y="-40" width="80" height="84" rx="12" fill="url(#metalH)"/><rect x="-30" y="40" width="60" height="38" rx="5" fill="#e9ecea"/><rect x="-24" y="66" width="8" height="14" fill="#c98e3a"/><rect x="16" y="66" width="8" height="14" fill="#c98e3a"/></g><g class="fan"><circle r="86" fill="#000" opacity="0"/>${[0, 120, 240].map((a) => `<path transform="rotate(${a})" d="M-7 -9C-32 -40-26 -78 2 -84C26 -80 20 -44 8 -8Z" fill="#d9742c"/><path transform="rotate(${a})" d="M-7 -9C-32 -40-26 -78 2 -84C4 -60 2 -30 0 -8Z" fill="#f09a55"/>`).join('')}<circle r="13" fill="#2d3234"/><circle r="4.5" fill="#d9dfe0"/></g><circle class="blur" r="82" fill="#e58a45" opacity="0"/>`,
  lamp: () => `<circle class="glow" cy="-28" r="150" fill="url(#glow-lamp)" opacity="0" pointer-events="none"/><rect x="-26" y="16" width="52" height="48" rx="5" fill="#2b3032" filter="url(#soft)"/><rect x="-17" y="0" width="34" height="24" fill="url(#metalH)"/><path d="M-17 6h34M-17 12h34M-17 18h34" stroke="#7d868a"/><path class="body" d="M-14 2C-16 -10-36 -22-36 -44A36 36 0 0 1 36 -44C36 -22 16 -10 14 2Z" fill="url(#glassG)" stroke="#b7c4c8"/><path d="M-6 2L-13 -36M6 2L13 -36" stroke="#8c969a" stroke-width="1.8"/><path class="fil" d="M-13 -36q3 -8 5.2 0t5.2 0t5.2 0t5.2 0t5.2 0" fill="none" stroke="#6f5b4a" stroke-width="2.4"/><path class="fil-broken" d="M-13 -36q3 -8 5.2 0M13 -36q-3 8-5.2 0" fill="none" stroke="#6f5b4a" stroke-width="2.4" opacity="0"/>`,
  servo: () => `<g filter="url(#soft)"><rect x="-98" y="-34" width="196" height="92" rx="6" fill="#2a63b0"/><rect class="body" x="-78" y="-48" width="156" height="128" rx="6" fill="#2f6fc4"/><rect x="-78" y="-48" width="156" height="128" rx="6" fill="url(#shade)" opacity=".25"/><circle cx="-88" cy="12" r="6" fill="var(--mat)"/><circle cx="88" cy="12" r="6" fill="var(--mat)"/></g>${txt(20, 64, 'SG90', 14, '#dbe8fb', 'font-weight="600"')}<g transform="translate(-26 8)"><circle r="40" fill="#2a63b0"/><g class="horn"><path d="M-10 -8L-7 -82A7 7 0 0 1 7 -82L10 -8A12 12 0 1 1 -10 -8Z" fill="#f1f3f0" stroke="#c3cac7"/><circle r="6" fill="#aeb6b4"/>${[26, 40, 54, 68, 80].map((y) => `<circle cy="${-y}" r="2" fill="#8d9694"/>`).join('')}</g></g>`,
  pir: () => `<rect class="body" x="-126" y="-96" width="252" height="192" rx="5" fill="#2c7a4d" filter="url(#soft)"/>${[[-114, -84], [114, -84], [-114, 84], [114, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="var(--mat)" stroke="#d2b45a" stroke-width="2"/>`).join('')}<g class="wach" fill="none" stroke="#ffb14a" stroke-width="4" stroke-linecap="round" opacity="0"><path d="M-98 -52a104 104 0 0 0 0 80M98 -52a104 104 0 0 1 0 80"/></g><rect x="-80" y="-92" width="160" height="160" rx="12" fill="#e9ece8"/><circle cy="-12" r="74" fill="#f6f7f3"/>${[72, 50, 27].map((r) => `<circle cy="-12" r="${r}" fill="none" stroke="#cfd5cf" stroke-width="1.6"/>`).join('')}${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return `<path d="M${r1(27 * Math.cos(a))} ${r1(-12 + 27 * Math.sin(a))}L${r1(72 * Math.cos(a))} ${r1(-12 + 72 * Math.sin(a))}" stroke="#cfd5cf" stroke-width="1.6"/>`; }).join('')}<ellipse cx="-22" cy="-42" rx="24" ry="14" fill="#fff" opacity=".8"/>${txt(-52, 87, 'VCC', 11, '#eaf6ee')}${txt(0, 84, 'OUT', 11, '#eaf6ee')}${txt(52, 87, 'GND', 11, '#eaf6ee')}`,
  joystick: () => `<rect class="body" x="-108" y="-130" width="216" height="260" rx="6" fill="#23292c" filter="url(#soft)"/>${[[-94, -116], [94, -116], [-94, 92], [94, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="var(--mat)" stroke="#8b9498" stroke-width="2"/>`).join('')}<g class="griff"><rect x="-74" y="-104" width="148" height="164" rx="8" fill="url(#metal)"/><circle cy="-22" r="66" fill="#14181a"/></g><g class="knob"><circle class="glanz" cy="-22" r="52" fill="url(#knob)" stroke="#0c0f10" stroke-width="2"/><circle cy="-22" r="34" fill="none" stroke="#4d565a" stroke-width="3"/><circle class="held" cy="-22" r="46" fill="none" stroke="#f5c451" stroke-width="5" opacity="0"/><ellipse cx="-14" cy="-42" rx="20" ry="10" fill="#fff" opacity=".12"/></g>${['GND', '5V', 'VRx', 'VRy', 'SW'].map((t, i) => txt(-72 + i * 36, 104, t, 11, '#dbe3e4')).join('')}`,
  stepper: () => { const X = [26, 52, 78, 104], K = ['#2f6fd0', '#e58bb0', '#e8c21c', '#e07a2a', '#cf3b30'];
    return `<g filter="url(#soft)"><rect x="-204" y="-34" width="204" height="44" rx="21" fill="url(#metalH)"/><circle cx="-190" cy="-12" r="7" fill="var(--mat)"/><circle cx="-14" cy="-12" r="7" fill="var(--mat)"/><rect class="body" x="8" y="-112" width="190" height="224" rx="5" fill="#2c7a4d"/></g>${K.map((f, i) => `<path d="M-52 ${46 + i * 6}C-10 ${64 + i * 6} -6 ${-70 - i * 5} ${34 + i * 13} -96" fill="none" stroke="${f}" stroke-width="4.5"/>`).join('')}<rect x="-138" y="56" width="72" height="28" rx="5" fill="#2f6fc4"/><circle cx="-102" cy="-12" r="82" fill="url(#metal)" stroke="#8b9498" stroke-width="2" filter="url(#soft)"/><circle cx="-102" cy="-12" r="70" fill="none" stroke="#aab3b7" stroke-width="1.5"/>${txt(-102, 46, '28BYJ-48', 13, '#5b6468', 'font-weight="600"')}<circle cx="-102" cy="-42" r="17" fill="#9aa4a8"/><g transform="translate(-102 -42)"><g class="zeiger"><path d="M-8 10L-5.5 -52L0 -64L5.5 -52L8 10A9 9 0 0 1 -8 10Z" fill="#f1f3f0" stroke="#b9c1be" stroke-width="1.5"/><path d="M-5.5 -50L0 -64L5.5 -50Z" fill="#d9542c"/><circle r="6.5" fill="#c98e3a"/><path d="M-6 0H6" stroke="#8a5f22" stroke-width="2"/></g></g><rect x="24" y="-106" width="70" height="20" rx="3" fill="#f4f5f2" stroke="#c3cac7"/><rect x="34" y="-62" width="56" height="92" rx="3" fill="#1c2022"/><path d="M56 -62a6 6 0 0 0 12 0" fill="#3a4144"/><text transform="translate(66 -16) rotate(90)" font-size="12" text-anchor="middle" fill="#c9d1d3">ULN2003A</text>${['A', 'B', 'C', 'D'].map((t, i) => `<g transform="translate(${116 + i * 21} -52)"><rect x="-6" y="-9" width="12" height="18" rx="2" fill="#6e2a24"/><rect class="l${i}" x="-6" y="-9" width="12" height="18" rx="2" fill="#ff5a42" opacity="0"/><circle class="s${i}" r="20" fill="url(#glow-lamp)" opacity="0" pointer-events="none"/></g>${txt(116 + i * 21, -26, t, 12, '#eaf6ee')}`).join('')}<rect x="112" y="-6" width="72" height="34" rx="2" fill="none" stroke="#eaf6ee" stroke-opacity=".5"/>${txt(148, 15, '5 V', 13, '#eaf6ee')}${[...X, 144, 170].map((x) => `<rect x="${x - 7}" y="94" width="14" height="14" rx="1.5" fill="#1b1f21"/><rect x="${x - 2.5}" y="98" width="5" height="12" fill="#d8b04a"/>`).join('')}${X.map((x, i) => txt(x, 88, `IN${i + 1}`, 11.5, '#eaf6ee', 'font-weight="600"')).join('')}${txt(144, 88, '−', 18, '#eaf6ee', 'font-weight="700"')}${txt(170, 88, '+', 18, '#eaf6ee', 'font-weight="700"')}`; },
  solar: () => `<rect class="body" x="-180" y="-120" width="360" height="236" rx="6" fill="#0f1c33" filter="url(#soft)"/>${Array.from({ length: 12 }, (_, i) => { const x = -170 + (i % 6) * 57, y = -110 + Math.floor(i / 6) * 106; return `<rect x="${x}" y="${y}" width="54" height="103" rx="2" fill="#1c3a72"/><path d="M${x + 18} ${y}v103M${x + 36} ${y}v103" stroke="#c9d3df" stroke-width="1.6"/>${[1, 2, 3, 4, 5, 6].map((k) => `<path d="M${x} ${y + k * 14.7}h54" stroke="#8ea6cc" stroke-width=".5"/>`).join('')}`; }).join('')}<rect class="licht" x="-180" y="-120" width="360" height="236" rx="6" fill="url(#sonne)" opacity="0"/>${txt(-20, 113, '+', 14, '#f0f3f2')}${txt(20, 113, '−', 14, '#f0f3f2')}`,
  meter: (p) => `<rect class="body" x="-80" y="-140" width="160" height="268" rx="14" fill="#d9a21d" filter="url(#soft)"/><rect x="-68" y="-128" width="136" height="244" rx="9" fill="#2a2f31"/><rect x="-58" y="-116" width="116" height="62" rx="4" fill="#b9c7b1"/><text class="d1" x="50" y="-78" font-size="24" text-anchor="end" fill="#1b231c" font-family="Martian Mono Variable, monospace">0</text><text class="d2" x="50" y="-61" font-size="11" text-anchor="end" fill="#1b231c"></text><circle cy="20" r="42" fill="#1b1e1f"/><g transform="translate(0 20) rotate(${{ V: -50, A: 0, O: 50 }[p.props.mode]})"><circle r="30" fill="url(#knob)"/><path d="M0 -28V-6" stroke="#f3f6f5" stroke-width="5" stroke-linecap="round"/></g>${txt(-44, -26, 'V', 14, '#eef2f1') + txt(0, -30, 'A', 14, '#eef2f1') + txt(44, -26, 'Ω', 14, '#eef2f1')}<circle cx="-32" cy="96" r="10" fill="#111"/><circle cx="-32" cy="96" r="10" fill="none" stroke="#d5382c" stroke-width="3"/><circle cx="32" cy="96" r="10" fill="#111"/><circle cx="32" cy="96" r="10" fill="none" stroke="#6b7375" stroke-width="3"/>`,
};
function bench(title, inner) {
  return `<rect class="body" x="-130" y="-86" width="260" height="172" rx="8" fill="#dfe4e2" filter="url(#soft)"/><rect x="-130" y="-86" width="260" height="172" rx="8" fill="none" stroke="#b1bab7"/><rect x="-116" y="-66" width="128" height="84" rx="4" fill="#0f1615"/>${inner}${txt(-52, 42, title, 11, '#48524f', 'letter-spacing=".5"')}<circle cx="44" cy="-30" r="19" fill="url(#knob)"/><circle cx="96" cy="-30" r="19" fill="url(#knob)"/><path d="M44 -46v10M96 -46v10" stroke="#eef2f1" stroke-width="3"/><circle cx="44" cy="52" r="13" fill="#d5382c"/><circle cx="44" cy="52" r="6" fill="#1a1c1d"/><circle cx="96" cy="52" r="13" fill="#2a2f31"/><circle cx="96" cy="52" r="6" fill="#0c0d0d"/>`;
}
const LEADC = { battery: ['rot', 'schwarz'], lab: ['rot', 'schwarz'], ac: ['orange', 'schwarz'], motor: ['rot', 'schwarz'], lamp: ['grau', 'grau'], servo: ['braun', 'rot', 'orange'], pir: ['rot', 'gelb', 'schwarz'], joystick: ['schwarz', 'rot', 'blau', 'gruen', 'weiss'], solar: ['rot', 'schwarz'], stepper: ['blau', 'violett', 'gelb', 'orange', 'schwarz', 'rot'], meter: ['rot', 'schwarz'] };

export const EXTRA_DEFS = `<radialGradient id="sonne" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#fff3c2" stop-opacity=".75"/><stop offset=".45" stop-color="#ffd98a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd98a" stop-opacity=".05"/></radialGradient><linearGradient id="cyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset=".28" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient><pattern id="mesh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4h8M4 0v8" stroke="#7b858a" stroke-width="1.6"/></pattern>`;

export function wireSvg(q, color, w = 5.2) {
  const d = curveD(q), c = WIRE[color] || WIRE.gelb;
  return `<path d="${d}" stroke="#14201b" stroke-opacity=".28" stroke-width="${w + 1.5}" fill="none" stroke-linecap="round" transform="translate(0 2.5)"/><path class="wbody" d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fff" stroke-opacity="${color === 'weiss' ? 0.8 : 0.32}" stroke-width="${w * 0.28}" fill="none" stroke-linecap="round" transform="translate(-.6 -1)"/>`;
}

// Ganzes Bauteil inklusive Beine, in Weltkoordinaten
export function drawPart(p) {
  const s = SHAPE[p.type], P = (v) => `${r1(v[0] * U)} ${r1(v[1] * U)}`;
  const at = (inner, rot = p.rot) => `<g transform="translate(${r1(p.x * U)} ${r1(p.y * U)}) rotate(${(rot || 0) * 90})">${inner}</g>`;
  if (p.type === 'board') return at(board(p));
  if (p.type === 'uno') return at(uno());
  if (s.kind === 'fixed') {
    const len = FIXED_LEGS[p.type];
    let l = ''; if (len) l = s.pins.map(([x, y]) => leg(`M${x * U} ${y * U}V${y * U - len}`)).join('');
    else if (p.type !== 'trafo') l = s.pins.map(([x, y]) => `<rect x="${x * U - 4}" y="${y * U - (y ? 8 : 4)}" width="8" height="12" rx="1.5" fill="url(#metalH)"/>`).join('');
    else l = s.pins.map(([x, y]) => leg(`M${x * U} ${y * U}H${x ? 100 : 20}`) + `<circle cx="${x * U}" cy="${y * U}" r="3.4" fill="#c98e3a"/>`).join('');
    return at(l + fixed[p.type](p));
  }
  if (s.kind === 'leads') {
    let l = '';
    p.ends.forEach((e, k) => { l += wireSvg(leadCurve(p, k), LEADC[p.type][k], 5) + PLUG(e[0] * U, e[1] * U, WIRE[LEADC[p.type][k]]); });
    return l + at(leads[p.type](p));
  }
  const [a, b] = p.ends, c = bodyCenter(p);
  if (isStand(p.type)) {
    const low = { led: 26, elko: 32, kerko: 12, ldr: 14, ntc: 10 }[p.type];
    const side = a[0] <= b[0] ? 1 : -1, y = c[1] * U + low, dx = { led: 6.5, elko: 8, kerko: 8, ldr: 7, ntc: 6 }[p.type];
    const L = (e, q, kink) => leg(`M${P(e)}C${r1(e[0] * U)} ${r1(e[1] * U - 9)} ${r1(c[0] * U + q)} ${r1(y + (kink ? 14 : 10))} ${r1(c[0] * U + q)} ${r1(y)}`);
    const flip = side < 0 && (p.type === 'led' || p.type === 'elko') ? ' scale(-1 1)' : '';
    let body = stand[p.type](p);
    if (flip && p.type === 'elko') body = body.replace(/<text /, '<text data-f="1" ').replace('translate(-5 27) rotate(-90)', 'translate(-5 27) scale(-1 1) rotate(-90) translate(0 6)');
    return L(a, -dx * side, true) + L(b, dx * side) + `<g transform="translate(${P(c)})${flip}">${body}</g>`;
  }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * U, ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, h = HALF[p.type];
  const k = h && L < h * 2 + 4 ? Math.max(0.55, (L - 4) / (h * 2)) : 1; // bei engem Abstand Körper etwas kleiner
  return `${leg(`M${P(a)}L${P(b)}`)}<g transform="translate(${P(c)}) rotate(${r1(ang)}) scale(${r1(k)})">${lying[p.type](p)}</g>`;
}

const set = (el, n, v) => { if (el && el.__v?.[n] !== v) { (el.__v ||= {})[n] = v; el.setAttribute(n, v); } };
const q = (root, s) => { const c = (root.__q ||= {}); return (c[s] ??= root.querySelector(s)); };
const bright = (i) => Math.min(1, Math.max(0, i / 0.018)) ** 0.42; // Augen empfinden Helligkeit nicht linear
// Zustand aus der Simulation ins Bild übertragen
export function updatePart(g, p, el, st, sim) {
  if (!el) return;
  const m = sim.fast ? el.q.m : el.mean; // schnellen Wechselstrom sieht das Auge gemittelt
  switch (p.type) {
    case 'led': { const b = st.broken ? 0 : bright(m[0]); st.b = b; set(q(g, '.glow'), 'opacity', r1(b * 0.95)); set(q(g, '.core'), 'opacity', r1(b * 0.85)); set(q(g, '.hot'), 'opacity', r1(b ** 1.6 * 0.85)); break; }
    case 'rgb': { const c = [0, 2, 3].map((k) => bright(el.d[k].i[0] ? m[k] : 0)); [0, 2, 3].forEach((k, i) => set(q(g, `.g${k}`), 'opacity', r1(c[i] * 0.8))); const mx = Math.max(...c); if (mx > 0.02) set(q(g, '.core'), 'fill', `rgb(${c.map((x) => Math.round(255 * (0.1 + 0.9 * (x / mx)))).join(',')})`); set(q(g, '.core'), 'opacity', r1(mx * 0.9)); break; }
    case 'seg7': [['e', 0], ['d', 1], ['c', 3], ['dp', 4], ['g', 5], ['f', 6], ['a', 8], ['b', 9]].forEach(([n, k]) => { const b = bright(m[k]); set(q(g, `.s-${n}`), 'fill', b < 0.03 ? '#4a4f4f' : `rgb(${Math.round(90 + 165 * b)},${Math.round(60 - 10 * b)},${Math.round(50 - 10 * b)})`); }); break;
    case 'uno': {
      const u = sim.uno, on = el.on && !st.trip; set(q(g, '.led-on'), 'opacity', on ? 1 : 0); set(q(g, '.usb'), 'opacity', p.props.usb ? 1 : 0);
      const l = on ? (u.pins[13].mode === 1 ? (u.pins[13].pwm != null ? u.pins[13].pwm / 255 : u.level(13, (sim.t - (sim.unoT0 || 0)) * 1e6)) : u.pins[13].out ? 0.1 : 0) : 0;
      set(q(g, '.led-l'), 'opacity', l); set(q(g, '.glow-l'), 'opacity', l * 0.8); set(q(g, '.led-tx'), 'opacity', on && u.tx > u.us ? 1 : 0); break;
    }
    case 'pot': set(q(g, '.knob'), 'transform', `translate(0 -12) rotate(${r1(-135 + p.props.pos * 270)})`); break;
    case 'button': set(q(g, '.cap'), 'transform', st.pressed || p.props.hold ? 'scale(.9)' : 'scale(1)'); set(q(g, '.held'), 'opacity', p.props.hold ? 1 : 0); break;
    case 'reed': set(q(g, '.mag'), 'opacity', p.props.magnet ? 1 : 0); set(q(g, '.za'), 'd', p.props.magnet ? 'M-44 -3Q-16 -3 12 .4' : 'M-44 -3Q-20 -3 12 -5.5'); break;
    case 'pir': set(q(g, '.wach'), 'opacity', p.props.move ? 1 : 0); break;
    case 'solar': set(q(g, '.licht'), 'opacity', r1((Math.log10(p.props.sun) / 3) ** 2)); break;
    case 'joystick': set(q(g, '.knob'), 'transform', `translate(${r1((st.zx ?? p.props.x) * 26)} ${r1((st.zy ?? p.props.y) * 26)})`); set(q(g, '.glanz'), 'r', st.pressed || p.props.hold ? 48 : 52); set(q(g, '.held'), 'opacity', p.props.hold ? 1 : 0); break;
    case 'slide': set(q(g, '.knob'), 'x', p.props.on ? 2 : -24); break;
    case 'relay': set(q(g, '.arm'), 'd', st.pos > 0.95 ? 'M22 -2L9 -14' : st.pos < 0.05 ? 'M22 -2L9 10' : 'M22 -2L7 -2'); break;
    case 'motor': { const w = st.w || 0, a = Math.abs(w); st.va = ((st.va || 0) + Math.sign(w) * Math.min(a * 0.6, 38) ) % 360; set(q(g, '.fan'), 'transform', `rotate(${r1(st.va)})`); set(q(g, '.fan'), 'opacity', r1(1 - Math.min(0.55, a / 1100))); set(q(g, '.blur'), 'opacity', r1(Math.min(0.4, a / 1500))); break; }
    case 'lamp': { const b = Math.max(0, Math.min(1.15, (st.T - 900) / 1800)) ** 2.2; set(q(g, '.glow'), 'opacity', r1(Math.min(1, b))); set(q(g, '.fil'), 'stroke', st.T < 750 ? '#6f5b4a' : `rgb(255,${Math.round(Math.min(245, 60 + ((st.T - 750) / 1950) * 180))},${Math.round(Math.min(220, Math.max(20, ((st.T - 1500) / 1500) * 200)))})`); set(q(g, '.fil'), 'opacity', st.broken ? 0 : 1); set(q(g, '.fil-broken'), 'opacity', st.broken ? 1 : 0); break; }
    case 'servo': set(q(g, '.horn'), 'transform', `rotate(${r1(90 - st.ang)})`); break;
    case 'stepper': set(q(g, '.zeiger'), 'transform', `rotate(${r1(-st.ang % 360)})`); for (let k = 0; k < 4; k++) { const h = Math.round(st.hell[k] ** 0.5 * 20) / 20; set(q(g, `.l${k}`), 'opacity', h); set(q(g, `.s${k}`), 'opacity', h * 0.6); } break;
    case 'buzzer': set(q(g, '.waves'), 'opacity', st.on ? 1 : 0); break;
    case 'piezo': set(q(g, '.waves'), 'opacity', st.tone ? 1 : 0); break;
    case 'fuse': set(q(g, '.wire-in'), 'opacity', st.broken ? 0 : 1); set(q(g, '.wire-out'), 'opacity', st.broken ? 1 : 0); break;
    case 'ldr': set(q(g, '.light'), 'opacity', r1(Math.min(0.8, Math.max(0, Math.log10(p.props.lux + 1) / 5)))); void ldrR; break;
    case 'ntc': case 'tmp36': set(q(g, '.warm'), 'opacity', r1(Math.min(0.85, Math.max(0, (p.props.temp - 25) / 80)))); break;
    case 'lcd': {
      const B = st.bild || lcdBild(p, sim);
      set(q(g, '.glass'), 'fill', B.hell ? '#b9e04a' : '#7f8f3e');
      [0, 1].forEach((i) => { const t = q(g, `.l${i}`), s = B.zeilen[i].trim() ? B.zeilen[i] : ''; if (t.__s !== s) { t.__s = s; t.textContent = s.replace(/[ \ue000-\ue007]/g, '\u00a0'); } });
      let d = ''; if (B.eigen) B.zeilen.forEach((z, r) => { for (let i = 0; i < 16; i++) { const k = z.charCodeAt(i) - EIGEN; if (k >= 0 && k < 8) d += PUNKTE(i, r, [...B.eigen.subarray(k * 8, k * 8 + 8)]); } });
      const cg = q(g, '.cg'), mk = q(g, '.mk'); if (cg.__d !== d) { cg.__d = d; cg.setAttribute('d', d); }
      const m1 = B.marke ? PUNKTE(...B.marke, B.block && sim.t % 0.8 < 0.4 ? Array(8).fill(31) : B.unter ? [0, 0, 0, 0, 0, 0, 0, 31] : []) : ''; if (mk.__d !== m1) { mk.__d = m1; mk.setAttribute('d', m1); set(mk, 'opacity', m1 ? 1 : 0); }
      break;
    }
    case 'lab': { const v = sim.volt(el.n[0]) - sim.volt(el.n[1]); const f = (x, d) => x.toFixed(d).replace('.', ','); const a = q(g, '.d1'), b = q(g, '.d2'); a.textContent = `${f(v, 2)} V`; b.textContent = `${f(Math.abs(m[0]), 3)} A${st.cc ? ' CC' : ''}`; break; }
    case 'ac': {
      const { amp, shape, freq } = p.props; const fn = (x) => (shape === 'sinus' ? Math.sin(2 * Math.PI * x) : shape === 'rechteck' ? (x < 0.5 ? 1 : -1) : x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4); void amp;
      if (g.__shape !== shape) { g.__shape = shape; let d = ''; for (let i = 0; i <= 60; i++) d += `${i ? 'L' : 'M'}${r1(-110 + i * 1.93)} ${r1(-24 - 30 * fn(i / 60 === 1 ? 0.9999 : i / 60))}`; q(g, '.scr').setAttribute('d', d); }
      const x = freq > 5 ? null : (sim.t * freq) % 1; const dt = q(g, '.dot'); set(dt, 'opacity', x === null ? 0 : 1); if (x !== null) { set(dt, 'cx', r1(-110 + x * 116)); set(dt, 'cy', r1(-24 - 30 * fn(x))); } break;
    }
    case 'meter': { const a = q(g, '.d1'), b = q(g, '.d2'), [t, u] = meterText(p, el, sim); if (a.textContent !== t) a.textContent = t; if (b.textContent !== u) b.textContent = u; break; }
  }
  const bk = !!st.broken; if (g.__bk !== bk) { g.__bk = bk; g.classList.toggle('broken', bk); }
}
export function meterText(p, el, sim) {
  const f = (x) => { const a = Math.abs(x); return x.toFixed(a >= 100 ? 1 : a >= 10 ? 2 : 3).replace('.', ',').replace('-', '−'); };
  const st = el.st, k = 0.12; // Anzeige träge wie ein echtes Gerät
  if (p.props.mode === 'O') { const v = (sim.vMean[el.n[0]] || 0) - (sim.vMean[el.n[1]] || 0), r = v / Math.max(3e-4 - v * 1e-3, 1e-12); if (r > 2e6 || r < -1) return ['OL', 'Ω']; return r >= 1000 ? [f(r / 1000), 'kΩ'] : [f(Math.max(0, r)), 'Ω']; }
  const volt = p.props.mode === 'V', alt = volt ? el.q.Ualt : el.q.alt[0], x = volt ? (alt ? el.q.Ur : el.q.U) : alt ? el.q.r[0] : el.q.m[0], w = alt ? '~' : '';
  st.dc = (st.dc ?? x) + k * (x - (st.dc ?? x));
  const y = Math.abs(st.dc) < 1e-7 ? 0 : st.dc;
  if (p.props.mode === 'V') return Math.abs(y) < 0.1995 ? [f(y * 1000), `mV${w}`] : [f(y), `V${w}`];
  return Math.abs(y) < 0.3995 ? [f(y * 1000), `mA${w}`] : [f(y), `A${w}`];
}
export { boardHoles, terminals };
