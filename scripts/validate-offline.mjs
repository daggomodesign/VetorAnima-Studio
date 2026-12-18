// Validação do HTML offline num navegador headless (Chromium).
// Não é um teste em telemóvel real: é uma simulação de viewport + motor de browser.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = 'file://' + path.resolve(here, '..', 'VetorAnima-Studio-offline.html');
const out = path.resolve(here, '..', 'validation');
const browser = await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']}:{});
const results = { file, requests: [], pageErrors: [], consoleErrors: [], diagnostics: '', screenshots: [] };

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('request', (r) => results.requests.push(r.url()));
  page.on('pageerror', (e) => results.pageErrors.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') results.consoleErrors.push(m.text()); });
  return { context, page };
}

// ---------- desktop ----------
const { context, page } = await newPage({ width: 1280, height: 800 });
await page.goto(file, { waitUntil: 'load' });
await page.locator('.manager').first().waitFor({ timeout: 30000 });
results.title = await page.title();
results.managerText = (await page.locator('body').innerText()).slice(0, 500);
await page.screenshot({ path: path.join(out, '01-manager-desktop.png'), fullPage: false });
results.screenshots.push('validation/01-manager-desktop.png');

// Diagnóstico: executa a suite no próprio browser (inclui os 7 testes de duplicação).
await page.getByRole('button', { name: 'Diagnóstico' }).click();
await page.locator('.modal').waitFor({ timeout: 10000 });
await page.getByRole('button', { name: /Executar testes/ }).click();
await page.waitForFunction(() => {
  const b = [...document.querySelectorAll('.modal button')].find((x) => /Executar testes|A executar/.test(x.textContent ?? ''));
  return !!b && /Executar testes/.test(b.textContent ?? '') && !b.disabled;
}, null, { timeout: 240000 });
const modal = await page.locator('.modal').innerText();
results.diagnostics = modal.split('\n').filter((l) => /Duplicação|passaram/.test(l)).join('\n');
results.diagnosticsPassed = [...modal.matchAll(/(\d+)\/(\d+) passaram/g)].at(-1)?.[0] ?? 'n/a';
await page.locator('.modal').getByText(/Duplicação: objeto animado/).first().scrollIntoViewIfNeeded().catch(() => undefined);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(out, '02-diagnostics-desktop.png'), fullPage: false });
results.screenshots.push('validation/02-diagnostics-desktop.png');
await page.locator('.modal button.btn.pri').filter({ hasText: 'Fechar' }).click();

// Abre o episódio demo a partir dos Modelos.
await page.getByRole('button', { name: 'Modelos',exact:true }).click();
const tokyo = page.getByText('Perseguição em Tóquio').first();
const card = tokyo.locator('xpath=ancestor::div[.//button[contains(., "Criar projeto editável")]][1]');
await card.getByRole('button', { name: 'Criar projeto editável' }).click();
await page.locator('[role=toolbar]').first().waitFor({ timeout: 60000 });
await page.waitForTimeout(1500);
results.studioText = (await page.locator('body').innerText()).slice(0, 600);
await page.locator('[aria-label="Área de desenho"]').first().waitFor({ timeout: 30000 }).catch(() => undefined);
await page.waitForTimeout(500);
results.canvasSvgLength = await page.locator('[aria-label="Área de desenho"]').first().evaluate((el) => el.innerHTML.length).catch(() => 0);
await page.screenshot({ path: path.join(out, '03-studio-desktop.png'), fullPage: false });
results.screenshots.push('validation/03-studio-desktop.png');
await context.close();

// ---------- viewport móvel (simulação, não telemóvel real) ----------
const mobile = await newPage({ width: 390, height: 844 });
await mobile.page.goto(file, { waitUntil: 'load' });
await mobile.page.locator('.manager').first().waitFor({ timeout: 30000 });
await mobile.page.screenshot({ path: path.join(out, '04-manager-mobile.png'), fullPage: false });
results.screenshots.push('validation/04-manager-mobile.png');
results.mobileText = (await mobile.page.locator('body').innerText()).slice(0, 300);
await mobile.context.close();

await browser.close();
const external = results.requests.filter((u) => !u.startsWith('file://') && !u.startsWith('data:') && !u.startsWith('blob:'));
results.externalRequests = external;
results.requestCount = results.requests.length;
console.log(JSON.stringify(results, null, 2));
if (external.length || results.pageErrors.length) process.exitCode = 1;
