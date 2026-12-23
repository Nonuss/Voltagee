import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Ohne feste Zeilenhöhe wächst das Codefeld mit den Zeilennummern mit, wird abgeschnitten und lässt sich nicht scrollen
test('Das Codefeld bleibt so hoch wie sein Rahmen', () => {
  const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8'), regel = css.match(/(?:^|\s)\.ed \{ display: grid;[^}]*\}/)?.[0];
  assert.ok(regel); assert.match(regel, /grid-template-rows: minmax\(0, 1fr\)/);
});
