import { readFileSync, writeFileSync } from 'node:fs';
const shared = readFileSync(new URL('./src/shared.js', import.meta.url), 'utf8');
for (const [src, out] of [['a-caderno', 'proposta-a-caderno'], ['b-conversa', 'proposta-b-conversa'], ['c-ingresso', 'proposta-c-ingresso'], ['d-confirma', 'proposta-d-confirma']]) {
  let html;
  try { html = readFileSync(new URL(`./src/${src}.html`, import.meta.url), 'utf8'); } catch { continue; }
  writeFileSync(new URL(`./out/${out}.html`, import.meta.url), html.replace('/*SHARED*/', shared));
  console.log('built', out);
}
