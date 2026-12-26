import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { armar, px, pz, ALTO } from './modelo.js';
import datos from './consolas/flx4.js';

const $ = (s) => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lienzo = $('#lienzo'), panel = $('#panel'), nombre = $('#nombre');
const crear = (tag, texto, clase) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };

const zonas = datos.zonas, conPartes = zonas.filter((z) => z.partes);
let modelo, elegido = null, zona = zonas[0], sucio = true, viaje = null, demo = null;

// ---------- Panel ----------
$('#modelo').textContent = datos.nombre;
for (const z of zonas) { const b = crear('button', z.nombre); b.onclick = () => irZona(z); z.boton = b; $('#zonas').append(b); }

function lista() {
  panel.replaceChildren();
  panel.append(crear('h2', 'Tocá cualquier parte de la consola'), crear('p', 'Te cuenta para qué es y cómo se usa. También podés elegirla de esta lista.', 'bajada'));
  for (const z of zona.partes ? [zona] : conPartes) {
    const s = crear('section', null, 'grupo'); s.append(crear('h3', z.titulo || z.nombre)); const ul = crear('ul');
    for (const c of modelo.controles.filter((c) => c.zona === z)) { const li = crear('li'), b = crear('button'); b.append(crear('span', c.nombre)); if (c.dice) b.append(crear('small', c.dice)); b.onclick = () => elegir(c); li.append(b); ul.append(li); }
    s.append(ul); panel.append(s);
  }
  panel.append(crear('p', 'Explicado con rekordbox en la compu. En Serato o en el celular algunas funciones cambian. El dibujo es una versión propia y simplificada.', 'nota'));
  panel.scrollTop = 0;
}

function ficha(c) {
  panel.replaceChildren();
  const cab = crear('div', null, 'cab'), volver = crear('button', 'Todas las partes', 'volver'); volver.onclick = () => irZona(zona); cab.append(volver);
  const mover = (d, t) => { const b = crear('button', t, 'paso'); b.onclick = () => { const l = modelo.controles; elegir(l[(l.indexOf(c) + d + l.length) % l.length]); }; return b; };
  cab.append(mover(-1, 'Anterior'), mover(1, 'Siguiente'));
  const h = crear('h2', c.nombre); panel.append(cab, h);
  panel.append(crear('p', [c.zona.titulo || c.zona.nombre, c.dice && `En la consola dice ${c.dice}`].filter(Boolean).join('. '), 'dice'));
  panel.append(crear('p', c.para, 'para'), crear('h3', 'Cómo se usa'));
  const ul = crear('ul', null, 'como'); c.como.forEach((t) => ul.append(crear('li', t))); panel.append(ul);
  if (c.shift) panel.append(crear('h3', 'Con SHIFT apretado'), crear('p', c.shift));
  if (c.consejo) panel.append(crear('h3', 'Consejo'), crear('p', c.consejo));
  panel.scrollTop = 0;
}

function pintarZona() { zonas.forEach((z) => z.boton.setAttribute('aria-pressed', z === zona)); const n = $('#zonas'), b = zona.boton; n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); }
function irZona(z) { cortarDemo(); elegido = null; zona = z; modelo.marcar(null); pintarZona(); lista(); medir(); encuadrar(z.vista); }

function elegir(c) {
  cortarDemo(); elegido = c; if (zona !== c.zona) { zona = c.zona; pintarZona(); }
  modelo.marcar(c); ficha(c); medir();
  const p = c.piezas.map((q) => q.p), xs = c.piezas.flatMap((q) => [q.p.x - q.ancho * 50, q.p.x + q.ancho * 50]), x0 = Math.min(...xs), x1 = Math.max(...xs), x = (x0 + x1) / 2;
  if (p[0].cara) encuadrar({ cara: p[0].cara, x, w: Math.max(x1 - x0 + 170, 260) });
  else { const ys = c.piezas.flatMap((q) => [q.p.y - q.prof * 50, q.p.y + q.prof * 50]), y0 = Math.min(...ys), y1 = Math.max(...ys); encuadrar({ x, y: (y0 + y1) / 2, w: Math.max(x1 - x0 + 90, 250), h: Math.max(y1 - y0 + 70, 200) }); }
  if (!quieto) demo = { c, t0: performance.now() + 550 };
  panel.focus({ preventScroll: true }); sucio = true;
}

// ---------- Escena ----------
const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.shadowMap.autoUpdate = false; render.toneMapping = T.NeutralToneMapping; render.toneMappingExposure = 1;
const escena = new T.Scene(), camara = new T.PerspectiveCamera(28, 1, .1, 200), control = new OrbitControls(camara, lienzo);
Object.assign(control, { enableDamping: true, dampingFactor: .12, minDistance: 2, maxDistance: 70, maxPolarAngle: 1.45, zoomToCursor: true, rotateSpeed: .6 });
control.addEventListener('change', () => { sucio = true; }); control.addEventListener('start', () => { viaje = null; nombre.hidden = true; });
const pm = new T.PMREMGenerator(render); escena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; escena.environmentIntensity = .5; pm.dispose();
const sol = new T.DirectionalLight('#fff6ea', 2.1); sol.position.set(-5, 11, -5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.normalBias = .035; sol.shadow.bias = -.0004;
Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 }); escena.add(sol);
const frente = new T.DirectionalLight('#dcecf5', .8); frente.position.set(4, 4, 9); escena.add(frente); const detras = frente.clone(); detras.position.set(-4, 4, -9); escena.add(detras);
const piso = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .34 })); piso.position.y = -ALTO + .03; piso.receiveShadow = true; escena.add(piso);

// Espacio libre que dejan el panel y el encabezado
let libre = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1;
function medir() {
  W = innerWidth; H = innerHeight; const r = panel.getBoundingClientRect(), arriba = $('header').getBoundingClientRect().bottom, bajo = r.width > W * .8;
  libre = bajo ? { x: 0, y: arriba, w: W, h: Math.max(80, r.top - arriba) } : { x: 0, y: arriba, w: r.left, h: H - arriba };
  render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(W, H, false); camara.aspect = W / H;
  camara.setViewOffset(W, H, W / 2 - (libre.x + libre.w / 2), H / 2 - (libre.y + libre.h / 2), W, H); sucio = true;
}
function encuadrar(v, ya = quieto) {
  const alto = v.cara ? 1.5 : v.h / 100, ancho = v.w / 100, polar = v.cara ? 1.2 : v.w > 900 ? .32 : .16, giro = v.cara === 'atras' ? Math.PI : 0;
  const meta = v.cara ? new T.Vector3(px(v.x), -.45, v.cara === 'atras' ? -2.8 : 2.8) : new T.Vector3(px(v.x), 0, pz(v.y));
  const tan = Math.tan(camara.fov * Math.PI / 360), dist = Math.max(ancho / (2 * tan * camara.aspect * libre.w / W), alto * (v.cara ? 1 : Math.cos(polar) + .08) / (2 * tan * libre.h / H)) + (v.cara ? .2 : .35);
  const s = new T.Spherical().setFromVector3(camara.position.clone().sub(control.target)); let dg = giro - s.theta; dg = Math.atan2(Math.sin(dg), Math.cos(dg));
  viaje = { t0: performance.now(), dur: ya ? 1 : 700, de: { m: control.target.clone(), r: s.radius, f: s.phi, g: s.theta }, a: { m: meta, r: dist, f: polar, g: s.theta + dg } }; sucio = true;
}
const suave = (k) => 1 - (1 - k) ** 4;
function cortarDemo() { if (demo) { demo.c.piezas.forEach((q) => q.mover?.(0)); demo = null; render.shadowMap.needsUpdate = sucio = true; } }

function cuadro(t) {
  requestAnimationFrame(cuadro);
  if (viaje) {
    const k = Math.min(1, Math.max(0, (t - viaje.t0) / viaje.dur)), e = suave(k), { de, a } = viaje, mez = T.MathUtils.lerp;
    control.target.lerpVectors(de.m, a.m, e); camara.position.setFromSphericalCoords(mez(de.r, a.r, e), mez(de.f, a.f, e), mez(de.g, a.g, e)).add(control.target); camara.lookAt(control.target);
    sucio = true; if (k === 1) viaje = null;
  } else control.update();
  if (demo && t > demo.t0) {
    // Cada pieza muestra su movimiento: apretar, girar o deslizar.
    const s = (t - demo.t0) / 1000, n = demo.c.piezas.length; let fin = true;
    demo.c.piezas.forEach((q, i) => {
      const boton = ['redondo', 'rect', 'pad'].includes(q.p.t), dur = boton ? .45 : 2, k = (s - i * (boton ? .16 : 0)) / dur;
      if (k < 1) fin = false; q.mover?.(k <= 0 || k >= 1 ? 0 : boton ? Math.sin(k * Math.PI) : Math.sin(k * Math.PI * 2) * .85);
    });
    render.shadowMap.needsUpdate = sucio = true; if (fin) demo = null;
  }
  if (sucio) { sucio = false; render.render(escena, camara); }
}

// ---------- Tocar ----------
const rayo = new T.Raycaster(), v = new T.Vector3();
function buscar(x, y, margen) {
  rayo.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camara);
  const h = rayo.intersectObjects([...modelo.tocables, modelo.cuerpo], false)[0]; if (h?.object.userData.control) return h.object.userData.control;
  // Si el dedo cayó al lado, elegimos la pieza más cercana de esa cara.
  if (!h) return null; let mejor = null, d = margen;
  for (const o of modelo.tocables) { const c = o.userData.control, p = c.piezas.find((q) => q.toque === o).p; if (p.t === 'plato' || p.t === 'borde' || (p.cara ? h.point.y > -.03 || (p.cara === 'atras') !== (h.point.z < 0) : h.point.y < -.03)) continue;
    o.getWorldPosition(v).project(camara); const e = Math.hypot((v.x + 1) / 2 * W - x, (1 - v.y) / 2 * H - y); if (e < d) { d = e; mejor = c; } }
  return mejor;
}
let baja = null;
lienzo.addEventListener('pointerdown', (e) => { baja = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
lienzo.addEventListener('pointerup', (e) => { if (!baja || !modelo || Math.hypot(e.clientX - baja.x, e.clientY - baja.y) > 9 || e.timeStamp - baja.t > 600) return; baja = null; const c = buscar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 16 : 26); if (c) elegir(c); });
lienzo.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons || !modelo) return; const c = buscar(e.clientX, e.clientY, 8); lienzo.style.cursor = c ? 'pointer' : 'grab'; nombre.hidden = !c; if (c) { nombre.textContent = c.nombre; nombre.style.transform = `translate(${Math.min(e.clientX + 16, W - 220)}px,${e.clientY + 20}px)`; } });
lienzo.addEventListener('pointerleave', () => { nombre.hidden = true; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && elegido) irZona(zona); });
let espera; addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { medir(); if (elegido) { const c = elegido; elegir(c); } else encuadrar(zona.vista, true); }, 120); });

// ---------- Arranque ----------
await Promise.all([600, 700].map((p) => document.fonts.load(`${p} 20px "Archivo Variable"`))).catch(() => {});
modelo = armar(datos, { anisotropia: Math.min(8, render.capabilities.getMaxAnisotropy()) });
escena.add(modelo.raiz); escena.updateMatrixWorld(true); render.shadowMap.needsUpdate = true;
pintarZona(); lista(); medir(); camara.position.set(0, 24, 14); encuadrar(zona.vista, true);
if (import.meta.env.DEV) window.prueba = { modelo, buscar, camara, control, elegido: () => elegido?.id, quieta: () => !viaje };
$('#espera').remove(); document.body.classList.add('lista'); requestAnimationFrame(cuadro);
