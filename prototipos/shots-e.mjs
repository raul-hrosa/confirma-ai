import { chromium } from '../apps/web/node_modules/@playwright/test/index.mjs';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///d:/Documentos/Projetos/reforma/prototipos/out/proposta-e-login.html');await p.waitForTimeout(900);
await p.screenshot({path:'shots/e-cel-entrar.png'});
await p.click('[data-view=cadastro]');await p.waitForTimeout(200);await p.screenshot({path:'shots/e-cel-cadastro.png'});
await p.click('[data-dev=web]');await p.waitForTimeout(300);await p.screenshot({path:'shots/e-web-cadastro.png'});
await p.click('[data-view=enviado]');await p.waitForTimeout(300);await p.screenshot({path:'shots/e-web-enviado.png'});
console.log(errs.length?errs:'none');await b.close();
