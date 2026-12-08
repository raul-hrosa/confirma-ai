import { chromium } from '../apps/web/node_modules/@playwright/test/index.mjs';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto('file:///d:/Documentos/Projetos/reforma/prototipos/out/proposta-d-confirma.html'); await p.waitForTimeout(800);
await p.click('[data-act=dev][data-arg=web]'); await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/d-web-1.png' });
await p.locator('[data-act=reminder]').first().click(); await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/d-web-2.png' });
console.log(errs.length?errs:'none'); await b.close();
