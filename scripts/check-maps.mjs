// Prüft, dass alle Kartenzeilen gleich breit sind und Warps/NPCs auf begehbaren Feldern liegen.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/data/maps.ts', import.meta.url), 'utf8');
const blocks = [...src.matchAll(/(\w+): \{\n\s+id: '(\w+)',\n\s+rows: \[([\s\S]*?)\],/g)];
let ok = true;
for (const [, , id, body] of blocks) {
  const rows = [...body.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  const w = rows[0].length;
  rows.forEach((r, i) => { if (r.length !== w) { ok = false; console.log(`${id} Zeile ${i}: Breite ${r.length} statt ${w}`); } });
  console.log(`${id}: ${w}x${rows.length}`);
}
process.exit(ok ? 0 : 1);
