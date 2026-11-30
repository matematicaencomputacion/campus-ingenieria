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
    // Manejo de endpoint de prueba de lead
    if (req.url.startsWith('/api/pymes/lead')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, leadId: 'lead_test_123' }));
      return;
    }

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

test('index.html: navegación superior y landing principal muestran botón visible "Comercios y PyMEs"', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  await page.goto(`${base}/index.html`, { waitUntil: 'load' });

  // Botón visible en la navegación superior
  const pymesBtn = page.locator('#nav-btn-pymes');
  await pymesBtn.waitFor({ state: 'visible', timeout: 5000 });
  const btnText = await pymesBtn.textContent();
  assert.match(btnText, /Comercios y PyMEs/);

  const href = await pymesBtn.getAttribute('href');
  assert.equal(href, 'pymes/');

  // Clic en el botón navega a /pymes/
  await Promise.all([
    page.waitForURL('**/pymes/'),
    pymesBtn.click(),
  ]);

  const pymesTitle = await page.locator('h1.hero-title').textContent();
  assert.match(pymesTitle, /Automatizá tareas repetitivas de tu comercio o PyME con Inteligencia Artificial/);

  await context.close();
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

test('/pymes/ formulario interactivo: validación de los 5 campos obligatorios y apertura condicional de "Otra"', async () => {
  const context = await browser.newContext({ viewport: { width: 414, height: 896 } });
  const page = await context.newPage();

  await page.goto(`${base}/pymes/`, { waitUntil: 'load' });

  // 1. Envío vacío -> debe marcar errores en todos los campos obligatorios
  await page.locator('#btn-submit').click();

  const isNombreInvalid = await page.locator('#input-nombre').evaluate((el) => el.classList.contains('is-invalid'));
  const isComercioInvalid = await page.locator('#input-comercio').evaluate((el) => el.classList.contains('is-invalid'));
  const isTareaInvalid = await page.locator('#input-tarea').evaluate((el) => el.classList.contains('is-invalid'));
  const isWaInvalid = await page.locator('#input-whatsapp').evaluate((el) => el.classList.contains('is-invalid'));
  const isFranjaInvalid = await page.locator('#input-franja').evaluate((el) => el.classList.contains('is-invalid'));

  assert.ok(isNombreInvalid, 'Nombre marcado como inválido');
  assert.ok(isComercioInvalid, 'Comercio marcado como inválido');
  assert.ok(isTareaInvalid, 'Tarea marcada como inválida');
  assert.ok(isWaInvalid, 'WhatsApp marcado como inválido');
  assert.ok(isFranjaInvalid, 'Franja horaria marcada como inválida');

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

test('/pymes/ envío completo: guarda lead, oculta form, muestra tarjeta de confirmación y botón secundario WhatsApp', async () => {
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();

  await page.goto(`${base}/pymes/`, { waitUntil: 'load' });

  // Completar los 5 campos obligatorios
  await page.locator('#input-nombre').fill('Gonzalo Rossi');
  await page.locator('#input-comercio').fill('Pinturería Central - Venta minorista');
  await page.locator('#input-tarea').selectOption('Facturación');
  await page.locator('#input-whatsapp').fill('11 3191-5953');
  await page.locator('#input-franja').selectOption('Tarde 14-19 hs');

  // Enviar formulario
  await page.locator('#btn-submit').click();

  // 1. Formulario original debe quedar oculto
  const formVisible = await page.locator('#pymes-form').evaluate((el) => el.style.display !== 'none');
  assert.equal(formVisible, false, 'El formulario original se oculta');

  // 2. Tarjeta de confirmación debe mostrarse inmediatamente
  const confirmCard = page.locator('#confirmation-card');
  await confirmCard.waitFor({ state: 'visible', timeout: 5000 });

  const confirmTitle = await page.locator('#confirmation-card h3').textContent();
  assert.match(confirmTitle, /¡Listo! Recibimos tus datos\. Te contactamos por WhatsApp en la franja horaria que elegiste/);

  // 3. Resumen de datos completados
  assert.equal(await page.locator('#summary-nombre').textContent(), 'Gonzalo Rossi');
  assert.equal(await page.locator('#summary-comercio').textContent(), 'Pinturería Central - Venta minorista');
  assert.equal(await page.locator('#summary-tarea').textContent(), 'Facturación');
  assert.equal(await page.locator('#summary-whatsapp').textContent(), '11 3191-5953');
  assert.equal(await page.locator('#summary-franja').textContent(), 'Tarde 14-19 hs');

  // 4. Botón secundario opcional para WhatsApp con datos prellenados
  const waBtn = page.locator('#whatsapp-instant-link');
  const targetUrl = await waBtn.getAttribute('href');
  assert.ok(targetUrl.startsWith('https://wa.me/5491131915953?text='), 'Enlace a wa.me con número 5491131915953');
  assert.ok(targetUrl.includes(encodeURIComponent('Gonzalo Rossi')), 'Mensaje incluye nombre');
  assert.ok(targetUrl.includes(encodeURIComponent('Pinturería Central - Venta minorista')), 'Mensaje incluye comercio');
  assert.ok(targetUrl.includes(encodeURIComponent('Facturación')), 'Mensaje incluye tarea');
  assert.ok(targetUrl.includes(encodeURIComponent('11 3191-5953')), 'Mensaje incluye WhatsApp');
  assert.ok(targetUrl.includes(encodeURIComponent('Tarde 14-19 hs')), 'Mensaje incluye franja');

  // 5. Verificar respaldo en localStorage
  const savedLeads = await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('campus_pymes_leads') || '[]');
  });
  assert.ok(Array.isArray(savedLeads), 'Leads guardados como array');
  assert.equal(savedLeads.length, 1, '1 lead guardado en localStorage');
  assert.equal(savedLeads[0].nombre, 'Gonzalo Rossi');
  assert.equal(savedLeads[0].tarea, 'Facturación');

  // 6. Botón de modificar vuelve a mostrar el formulario
  await page.locator('#btn-nuevo-envio').click();
  const formVisibleAgain = await page.locator('#pymes-form').evaluate((el) => el.style.display !== 'none');
  assert.equal(formVisibleAgain, true, 'Formulario visible nuevamente al hacer clic en modificar');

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
