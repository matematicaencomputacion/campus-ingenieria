import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json',
};

let server;
let base;
let browser;

before(async () => {
  server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403).end('forbidden');
      return;
    }

    fs.stat(filePath, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404).end('not found');
        return;
      }
      const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      fs.createReadStream(filePath).pipe(res);
    });
  });

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  browser = await chromium.launch();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('/pymes/ carga limpiamente en móvil (390px) sin errores de consola ni login', async () => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(`${base}/pymes/`, { waitUntil: 'load' });

  assert.equal(consoleErrors.length, 0, 'Cero console.error');
  assert.equal(pageErrors.length, 0, 'Cero pageerror');

  // Verificar título Hero
  const titleText = await page.locator('h1.hero-title').textContent();
  assert.match(titleText, /Automatizá tareas repetitivas de tu comercio o PyME con Inteligencia Artificial/);

  // Verificar subtítulo Hero
  const subtitleText = await page.locator('p.hero-subtitle').textContent();
  assert.match(subtitleText, /Entrenamiento práctico paso a paso con docentes especializados/);

  // Verificar los 3 pasos
  const stepTitles = await page.locator('.step-card h3').allTextContents();
  assert.equal(stepTitles.length, 3, 'Tiene 3 pasos');
  assert.match(stepTitles[0], /Diagnóstico de 10 min de tu operación actual/);
  assert.match(stepTitles[1], /Implementación guiada paso a paso con docente especializado/);
  assert.match(stepTitles[2], /Solución funcionando en tu negocio para que ganes tiempo para vender y crecer/);

  await context.close();
});

test('/pymes/ formulario interactivo: validación de campos obligatorios y apertura condicional de "Otra"', async () => {
  const context = await browser.newContext({ viewport: { width: 414, height: 896 } });
  const page = await context.newPage();

  await page.goto(`${base}/pymes/`, { waitUntil: 'load' });

  // 1. Envío vacío -> debe marcar errores
  await page.locator('#btn-submit').click();

  const isNombreInvalid = await page.locator('#input-nombre-comercio').evaluate((el) => el.classList.contains('is-invalid'));
  const isTareaInvalid = await page.locator('#input-tarea').evaluate((el) => el.classList.contains('is-invalid'));
  const isWaInvalid = await page.locator('#input-whatsapp').evaluate((el) => el.classList.contains('is-invalid'));

  assert.ok(isNombreInvalid, 'Nombre marcado como inválido');
  assert.ok(isTareaInvalid, 'Tarea marcada como inválida');
  assert.ok(isWaInvalid, 'WhatsApp marcado como inválido');

  // 2. Probar selección de "Otra" -> muestra el campo adicional
  const otraBoxHiddenBefore = await page.locator('#box-otra-tarea').evaluate((el) => el.style.display === 'none');
  assert.ok(otraBoxHiddenBefore, 'Campo "Otra" inicialmente oculto');

  await page.locator('#input-tarea').selectOption('Otra');
  const otraBoxVisibleAfter = await page.locator('#box-otra-tarea').evaluate((el) => el.style.display !== 'none');
  assert.ok(otraBoxVisibleAfter, 'Campo "Otra" visible tras seleccionarlo');

  // 3. Seleccionar otra opción -> se vuelve a ocultar
  await page.locator('#input-tarea').selectOption('Control de stock');
  const otraBoxHiddenAgain = await page.locator('#box-otra-tarea').evaluate((el) => el.style.display === 'none');
  assert.ok(otraBoxHiddenAgain, 'Campo "Otra" se oculta si se elige otra tarea');

  await context.close();
});

test('/pymes/ genera la URL de WhatsApp correcta y activa redirección al enviar', async () => {
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();

  // Interceptar la petición de wa.me para que no intente conexión a internet
  await page.route('https://wa.me/**', (route) => {
    route.abort();
  });

  await page.goto(`${base}/pymes/`, { waitUntil: 'load' });

  // Completar los 3 campos obligatorios
  await page.locator('#input-nombre-comercio').fill('Gonzalo R. - Pinturería Central');
  await page.locator('#input-tarea').selectOption('Facturación');
  await page.locator('#input-whatsapp').fill('11 9876-5432');

  const [request] = await Promise.all([
    page.waitForRequest((req) => req.url().includes('wa.me')),
    page.locator('#btn-submit').click(),
  ]);

  const targetUrl = request.url();
  assert.ok(targetUrl.startsWith('https://wa.me/5491131915953?text='), 'Enlace a wa.me con número 5491131915953');
  assert.ok(targetUrl.includes(encodeURIComponent('Gonzalo R. - Pinturería Central')), 'Mensaje incluye nombre y comercio');
  assert.ok(targetUrl.includes(encodeURIComponent('Facturación')), 'Mensaje incluye la tarea seleccionada');
  assert.ok(targetUrl.includes(encodeURIComponent('11 9876-5432')), 'Mensaje incluye el WhatsApp de contacto');
  assert.ok(targetUrl.includes(encodeURIComponent('10 minutos')), 'Mensaje menciona entrevista de 10 minutos');

  await context.close();
});

test('/pymes.html en la raíz carga limpiamente en desktop (1440px)', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto(`${base}/pymes.html`, { waitUntil: 'load' });
  const title = await page.locator('h1.hero-title').textContent();
  assert.match(title, /Automatizá tareas repetitivas de tu comercio o PyME con Inteligencia Artificial/);

  await context.close();
});
