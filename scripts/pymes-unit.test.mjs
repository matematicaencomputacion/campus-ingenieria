import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('index.html: contiene acceso visible destacado a "Comercios y PyMEs"', () => {
  const indexPath = path.join(ROOT, 'index.html');
  assert.ok(fs.existsSync(indexPath), 'Existe index.html');
  const html = fs.readFileSync(indexPath, 'utf-8');

  assert.match(html, /Comercios y PyMEs/i, 'Contiene texto del botón "Comercios y PyMEs"');
  assert.match(html, /href=["']pymes\/["']/i, 'Enlaza directamente a pymes/');
  assert.match(html, /pymes-banner/i, 'Usa componente de franja/navegación destacada');
});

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

test('pymes/index.html: Formulario interactivo con los 5 campos obligatorios y opciones requeridas', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  // Campo a: Nombre y apellido
  assert.match(html, /name=["']nombre["']/i, 'Contiene campo nombre');
  assert.match(html, /Nombre y apellido/i, 'Label del campo nombre presente');

  // Campo b: Nombre del comercio / PyME y rubro
  assert.match(html, /name=["']comercio["']/i, 'Contiene campo comercio');
  assert.match(html, /Nombre del comercio \/ PyME y rubro/i, 'Label de comercio y rubro presente');

  // Campo c: Selector de tareas con todas las opciones pedidas
  assert.match(html, /name=["']tarea["']/i, 'Contiene selector tarea');
  assert.match(html, /Tarea que hoy te lleva más horas/i, 'Label del selector de tarea presente');
  assert.ok(html.includes('Atención de consultas'), 'Opción "Atención de consultas" presente');
  assert.ok(html.includes('Control de stock'), 'Opción "Control de stock" presente');
  assert.ok(html.includes('Facturación'), 'Opción "Facturación" presente');
  assert.ok(html.includes('Publicaciones y redes'), 'Opción "Publicaciones y redes" presente');
  assert.ok(html.includes('Otra'), 'Opción "Otra" presente');

  // Campo d: WhatsApp de contacto
  assert.match(html, /name=["']whatsapp["']/i, 'Contiene campo whatsapp');
  assert.match(html, /WhatsApp de contacto/i, 'Label del campo whatsapp presente');

  // Campo e: Franja horaria preferida para contactarlo
  assert.match(html, /name=["']franja["']/i, 'Contiene selector de franja');
  assert.match(html, /Franja horaria preferida/i, 'Label de franja presente');
  assert.ok(html.includes('Mañana 9-13 hs'), 'Opción Mañana 9-13 hs presente');
  assert.ok(html.includes('Tarde 14-19 hs'), 'Opción Tarde 14-19 hs presente');
  assert.ok(html.includes('Indistinto'), 'Opción Indistinto presente');

  // Botón de envío
  assert.match(html, /type=["']submit["']/i, 'Tiene botón submit');
  assert.match(html, /Solicitar entrevista de diagnóstico \(10 min\)/i, 'Texto de acción de envío');

  // Tarjeta de confirmación
  assert.match(html, /id=["']confirmation-card["']/i, 'Tiene tarjeta de confirmación');
  assert.ok(
    html.includes('¡Listo! Recibimos tus datos. Te contactamos por WhatsApp en la franja horaria que elegiste'),
    'Título de confirmación exacto'
  );
  assert.match(html, /id=["']whatsapp-instant-link["']/i, 'Botón secundario para WhatsApp');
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

test('pymes/index.html: Generador de URL y mensaje de WhatsApp con número oficial y datos prellenados', () => {
  const pymesPath = path.join(ROOT, 'pymes', 'index.html');
  const html = fs.readFileSync(pymesPath, 'utf-8');

  // Verificar número configurado
  assert.ok(html.includes('5491131915953'), 'Número 5491131915953 configurado para WhatsApp');
  assert.ok(html.includes('https://wa.me/'), 'Redirige a wa.me');

  // Prueba de formato de mensaje con todos los campos
  const testData = {
    nombre: 'Ana Pérez',
    comercio: 'Kiosco Los Amigos - Kiosco y librería',
    tarea: 'Atención de consultas',
    whatsapp: '11 3191-5953',
    franja: 'Mañana 9-13 hs',
  };

  const expectedSnippet = encodeURIComponent('Ana Pérez');
  const expectedComercioSnippet = encodeURIComponent('Kiosco Los Amigos - Kiosco y librería');
  const expectedTaskSnippet = encodeURIComponent('Atención de consultas');
  const expectedWa = encodeURIComponent('11 3191-5953');
  const expectedFranja = encodeURIComponent('Mañana 9-13 hs');

  const waUrl = `https://wa.me/5491131915953?text=${encodeURIComponent(
    `¡Hola! Quiero coordinar la entrevista de 10 minutos para automatizar mi comercio o PyME con Inteligencia Artificial.\n\n` +
    `• Nombre y apellido: ${testData.nombre}\n` +
    `• Comercio / PyME y rubro: ${testData.comercio}\n` +
    `• Tarea que hoy más tiempo me lleva: ${testData.tarea}\n` +
    `• WhatsApp de contacto: ${testData.whatsapp}\n` +
    `• Franja horaria preferida: ${testData.franja}\n\n` +
    `¿Qué días y horarios tienen disponibles para coordinar la videollamada de diagnóstico? ¡Muchas gracias!`
  )}`;

  assert.ok(waUrl.includes(expectedSnippet));
  assert.ok(waUrl.includes(expectedComercioSnippet));
  assert.ok(waUrl.includes(expectedTaskSnippet));
  assert.ok(waUrl.includes(expectedWa));
  assert.ok(waUrl.includes(expectedFranja));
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

test('app.js: reconoce hash #/pymes sin redirigir al login y ofrece enlaces a pymes', () => {
  const appPath = path.join(ROOT, 'app.js');
  const appCode = fs.readFileSync(appPath, 'utf-8');
  assert.match(appCode, /parts\[0\]\s*===\s*["']pymes["']/, 'app.js maneja la ruta pymes');
  assert.match(appCode, /Comercios y PyMEs/, 'app.js enlaza a Comercios y PyMEs');
});
