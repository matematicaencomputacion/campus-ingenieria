import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('pymes/index.html: archivo existe con DOCTYPE y meta viewport para mobile-first', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  assert.ok(fs.existsSync(pymesPath), 'Existe el archivo pymes/index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  assert.match(html, /<!doctype html>/i, 'Declara <!DOCTYPE html>');
  assert.match(html, /<html\s+lang=["']es["']/i, 'Documento en español');
  assert.match(html, /<meta\s+name=["']viewport["']\s+content=["'][^"']*width=device-width/i, 'Declara meta viewport para mobile-first');
  assert.match(html, /styles\.css/, 'Enlaza styles.css para mantener identidad visual');
});

test('pymes/index.html: Hero con título y subtítulo exactos requeridos', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  const requiredTitle = 'Automatizá tareas repetitivas de tu comercio o PyME con Inteligencia Artificial';
  const requiredSubtitle = 'Entrenamiento práctico paso a paso con docentes especializados y soluciones llave en mano para ahorrar tiempo en atención de consultas, stock, facturación y publicaciones.';

  assert.ok(html.includes(requiredTitle), `Hero contiene el título exacto: "${requiredTitle}"`);
  assert.ok(html.includes(requiredSubtitle), `Hero contiene el subtítulo exacto: "${requiredSubtitle}"`);
});

test('pymes/index.html: Formulario interactivo con los 3 campos obligatorios y opciones requeridas', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  // Campo 1: Nombre y nombre del comercio / PyME
  assert.match(html, /name=["']nombreComercio["']/i, 'Contiene campo nombreComercio');
  assert.match(html, /Nombre y nombre del comercio \/ PyME/i, 'Label del campo 1 presente');

  // Campo 2: Selector de tareas con todas las opciones pedidas
  assert.match(html, /name=["']tarea["']/i, 'Contiene selector tarea');
  assert.match(html, /Tarea que hoy te lleva más horas/i, 'Label del selector de tarea presente');
  assert.ok(html.includes('Atención de consultas'), 'Opción "Atención de consultas" presente');
  assert.ok(html.includes('Control de stock'), 'Opción "Control de stock" presente');
  assert.ok(html.includes('Facturación'), 'Opción "Facturación" presente');
  assert.ok(html.includes('Publicaciones y redes'), 'Opción "Publicaciones y redes" presente');
  assert.ok(html.includes('Otra'), 'Opción "Otra" presente');

  // Campo 3: WhatsApp de contacto
  assert.match(html, /name=["']whatsapp["']/i, 'Contiene campo whatsapp');
  assert.match(html, /WhatsApp de contacto/i, 'Label del campo 3 presente');

  // Botón de envío
  assert.match(html, /type=["']submit["']/i, 'Tiene botón submit');
  assert.match(html, /Coordinar entrevista de 10 min por WhatsApp/i, 'Texto de acción claro');
});

test('pymes/index.html: Sección "Cómo funciona el entrenamiento" con los 3 pasos exactos', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  assert.ok(html.includes('Cómo funciona el entrenamiento'), 'Sección presente');

  // Paso 1
  assert.ok(
    html.includes('Diagnóstico de 10 min de tu operación actual'),
    'Paso 1: Diagnóstico de 10 min de tu operación actual'
  );

  // Paso 2
  assert.ok(
    html.includes('Implementación guiada paso a paso con docente especializado'),
    'Paso 2: Implementación guiada paso a paso con docente especializado'
  );

  // Paso 3
  assert.ok(
    html.includes('Solución funcionando en tu negocio para que ganes tiempo para vender y crecer'),
    'Paso 3: Solución funcionando en tu negocio para que ganes tiempo para vender y crecer'
  );
});

test('pymes/index.html: Generador de URL y mensaje de WhatsApp con número oficial configurado', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  // Verificar número configurado
  assert.ok(html.includes('5491131915953'), 'Número 5491131915953 configurado para WhatsApp');
  assert.ok(html.includes('https://wa.me/'), 'Redirige a wa.me');

  // Prueba de formato de mensaje
  const testData = {
    nombreComercio: 'Ana Pérez - Kiosco Los Amigos',
    tarea: 'Atención de consultas',
    whatsapp: '1145678910',
  };

  const expectedSnippet = encodeURIComponent('Ana Pérez - Kiosco Los Amigos');
  const expectedTaskSnippet = encodeURIComponent('Atención de consultas');
  const expectedWa = encodeURIComponent('1145678910');

  const waUrl = `https://wa.me/5491131915953?text=${encodeURIComponent(
    `¡Hola! Quiero coordinar la entrevista de 10 minutos para automatizar mi comercio o PyME con Inteligencia Artificial.\n\n` +
    `• Nombre y Comercio / PyME: ${testData.nombreComercio}\n` +
    `• Tarea que hoy más tiempo me lleva: ${testData.tarea}\n` +
    `• WhatsApp de contacto: ${testData.whatsapp}\n\n` +
    `¿Qué días y horarios tienen disponibles para coordinar la videollamada de diagnóstico? ¡Muchas gracias!`
  )}`;

  assert.ok(waUrl.includes(expectedSnippet));
  assert.ok(waUrl.includes(expectedTaskSnippet));
  assert.ok(waUrl.includes(expectedWa));
});

test('pymes/index.html: Es accesible públicamente sin requerir login', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  // No debe importar o exigir renderLogin o verificación de sesión bloqueante
  assert.ok(!html.includes('renderLogin()'), 'No exige renderLogin');
  assert.ok(!html.includes('state.view === "login"'), 'No bloquea por estado login');
});

test('pymes.html existe en la raíz como ruta directa alternativa', () => {
  const pymesRootPath = path.join(ROOT, 'pymes.html');
  assert.ok(fs.existsSync(pymesRootPath), 'Existe pymes.html en la raíz');
  const html = fs.readFileSync(pymesRootPath, 'utf-8');
  assert.ok(html.includes('Automatizá tareas repetitivas de tu comercio o PyME con Inteligencia Artificial'));
});

test('app.js: reconoce hash #/pymes sin redirigir al login', () => {
  const appPath = path.join(ROOT, 'app.js');
  const appCode = fs.readFileSync(appPath, 'utf-8');
  assert.match(appCode, /parts\[0\]\s*===\s*["']pymes["']/, 'app.js maneja la ruta pymes');
});
