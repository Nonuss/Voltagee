// Rechteck um die Zeichnung eines Teils. Manche ragen über ihre Anschlüsse hinaus
import { bounds } from '../core/edit.js';

export function umriss(p, b = bounds({ parts: [p], wires: [] })) {
  const { type } = p; if (type === 'uno') return { x: p.x - 2.6, y: p.y - 0.4, w: 30, h: 22 };
  let { x, y, w, h } = b;
  if (['led', 'ldr', 'ntc', 'kerko'].includes(type)) { y -= 3.4; h += 3.6; x -= 0.6; w += 1.2; } if (type === 'elko') { y -= 5; h += 5; x -= 0.6; w += 1.2; } if (['npn', 'pnp', 'tmp36'].includes(type)) { y -= 2.8; h += 2.6; } if (type === 'rgb') { y -= 3.6; h += 3.6; } if (type === 'pot') { x -= 1.2; w += 2.4; y -= 4; h += 3.6; } if (type === 'button') { x -= 0.4; w += 0.8; } if (type === 'slide') { x -= 1.4; w += 2.8; y -= 1; h += 1; } if (['buzzer', 'piezo'].includes(type)) { y -= 1.4; h += 2.8; } if (type === 'seg7') { x -= 0.4; w += 0.8; } if (type === 'motor') { y -= 1; h += 1; x -= 0.4; w += 0.8; }
  if (type === 'reed') { y -= 2.2; h += 2.2; } if (type === 'battery') { x = p.x - 3.4; y = p.y - 6.4; w = 12; h = 12.4; }
  return { x, y, w, h };
}
