import '@fontsource-variable/mona-sans/wdth.css';
import './style.css';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { armar, normalizar } from './modelo.js';
import catalogo from './catalogo.js';
import { crearPista, luces } from './pista.js';

const $ = (s) => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lienzo = $('#lienzo'), panel = $('#panel'), nombre = $('#nombre');
const crear = (tag, texto, clase) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };

let datos, zonas = [], conPartes = [], modelo, elegido = null, rozado = null, zona, sucio = true, viaje = null, demo = null, moviendo = !quieto;

// ---------- Panel ----------
function botonesZona() {
  $('#modelo').textContent = datos.nombre; $('#zonas').replaceChildren();
  for (const z of zonas) { const b = crear('button', z.nombre); b.onclick = () => irZona(z); z.boton = b; $('#zonas').append(b); }
}
// Plano de la consola dibujado con los mismos datos del 3D: muestra dónde está cada control.
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
function plano() {
  const { W: w, H: h } = datos, f = 46, s = svg('svg', { viewBox: `-4 ${-f - 14} ${w + 8} ${h + f * 2 + 28}`, class: 'plano', 'aria-hidden': 'true' });
  s.append(svg('rect', { x: 0, y: 0, width: w, height: h, rx: 14, class: 'cuerpo' }), svg('rect', { x: 14, y: -f - 8, width: w - 28, height: f, rx: 6, class: 'cuerpo' }), svg('rect', { x: 14, y: h + 8, width: w - 28, height: f, rx: 6, class: 'cuerpo' }));
  for (const c of modelo.controles) {
    const g = svg('g', { class: c === elegido ? 'elegido' : zona.partes && c.zona !== zona ? 'lejos' : '' });
    for (const q of c.piezas) { const p = q.p, y = p.cara ? (p.cara === 'atras' ? -f / 2 - 8 : h + 8 + f / 2) : p.y, a = q.ancho * 100, b = p.cara ? Math.min(30, q.prof * 100) : q.prof * 100; g.append(q.radio > 5 ? svg('circle', { cx: p.x, cy: y, r: Math.min(a, p.cara ? 26 : a) / 2 }) : svg('rect', { x: p.x - a / 2, y: y - b / 2, width: a, height: b, rx: 4 })); }
    g.onclick = () => elegir(c); s.append(g);
  }
  if (elegido) s.append(s.querySelector('.elegido')); return s;
}
function indice(donde, zs) {
  for (const z of zs) {
    const s = crear('section', null, 'grupo'); s.append(crear('h3', z.titulo || z.nombre)); const ul = crear('ul');
    for (const c of modelo.controles.filter((c) => c.zona === z)) {
      const li = crear('li'), b = crear('button'); b.append(crear('span', c.nombre)); if (c.dice) b.append(crear('small', c.dice)); if (c === elegido) b.setAttribute('aria-current', 'true');
      b.onclick = () => elegir(c); b.onpointerenter = () => rozar(c); b.onpointerleave = () => rozar(null); li.append(b); ul.append(li);
    }
    s.append(ul); donde.append(s);
  }
}
function lista() {
  const p = crear('div', null, 'contenido'), t = crear('div', null, 'cabeza'); t.append(crear('h2', zona.partes ? zona.titulo || zona.nombre : datos.nombre), crear('p', 'Tocá cualquier control de la consola para saber para qué es y cómo se usa.', 'para')); p.append(plano(), t);
  const primero = modelo.controles.find((c) => !zona.partes || c.zona === zona), b = crear('button', 'Recorrer de a uno', 'recorrer'); b.onclick = () => elegir(primero); t.append(b);
  indice(p, zona.partes ? [zona] : conPartes);
  p.append(crear('p', `Explicado con ${datos.programa}. En otros programas o versiones, algunas funciones cambian. El dibujo es una versión propia y simplificada.`, 'nota'));
  panel.replaceChildren(p); panel.scrollTop = 0;
}

function ficha(c) {
  const p = crear('div', null, 'contenido'), t = crear('div', null, 'cabeza'), d = crear('dl'), l = modelo.controles;
  t.append(crear('h2', c.nombre)); const donde = crear('p', null, 'donde'); donde.append(crear('span', c.zona.titulo || c.zona.nombre)); if (c.dice) donde.append(crear('b', c.dice)); t.append(donde, crear('p', c.para, 'para'));
  const fila = (n, ...x) => { const f = crear('div'), dd = crear('dd'); dd.append(...x); f.append(crear('dt', n), dd); d.append(f); };
  fila('Cómo se usa', ...c.como.map((x) => crear('p', x))); if (c.shift) fila('Con SHIFT', crear('p', c.shift)); if (c.consejo) fila('Consejo', crear('p', c.consejo));
  const pie = crear('div', null, 'pie'); for (const [q, n] of [[-1, 'Anterior'], [1, 'Siguiente']]) { const o = l[(l.indexOf(c) + q + l.length) % l.length], b = crear('button'); b.append(crear('small', n), crear('span', o.nombre)); b.onclick = () => elegir(o); pie.append(b); }
  const v = crear('button', 'Ver todas', 'todas'); v.onclick = () => irZona(zona); p.append(v, plano(), t, d, pie); panel.replaceChildren(p); panel.scrollTop = 0;
}

function pintarZona() { zonas.forEach((z) => z.boton.setAttribute('aria-pressed', z === zona)); const n = $('#zonas'), b = zona.boton; n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); }
function irZona(z) { cortarDemo(); rozar(null); elegido = null; zona = z; modelo.marcar(null); pintarZona(); lista(); medir(); encuadrar(z.vista); }
function rozar(c) { if (rozado === c || !modelo) return; rozado = c; modelo.rozar(c === elegido ? null : c); sucio = true; }

function elegir(c) {
  cortarDemo(); rozar(null); elegido = c; if (zona !== c.zona) { zona = c.zona; pintarZona(); }
  modelo.marcar(c); ficha(c); medir();
  const p = c.piezas.map((q) => q.p), xs = c.piezas.flatMap((q) => [q.p.x - q.ancho * 50, q.p.x + q.ancho * 50]), x0 = Math.min(...xs), x1 = Math.max(...xs), x = (x0 + x1) / 2;
  // Nos acercamos sin perder de vista qué hay alrededor.
  if (p[0].cara) encuadrar({ cara: p[0].cara, x, w: Math.max(x1 - x0 + 220, 420) });
  else { const ys = c.piezas.flatMap((q) => [q.p.y - q.prof * 50, q.p.y + q.prof * 50]), y0 = Math.min(...ys), y1 = Math.max(...ys), m = Math.max(datos.W, datos.H) * .4; encuadrar({ x, y: (y0 + y1) / 2, w: Math.max(x1 - x0 + 120, m), h: Math.max(y1 - y0 + 90, m * .55) }); }
  if (!quieto) demo = { c, t0: performance.now() + 550 };
  panel.focus({ preventScroll: true }); sucio = true;
}

// ---------- Escena ----------
const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.shadowMap.autoUpdate = false; render.toneMapping = T.NeutralToneMapping;
render.setClearColor(0, 0);
const escena = new T.Scene(), camara = new T.PerspectiveCamera(34, 1, .5, 200), control = new OrbitControls(camara, lienzo);
Object.assign(control, { enableDamping: true, dampingFactor: .12, minDistance: 3, maxDistance: 70, maxPolarAngle: 1.45, zoomToCursor: true, rotateSpeed: .6 });
control.addEventListener('change', () => { sucio = true; }); control.addEventListener('start', () => { viaje = null; nombre.hidden = true; });
// Lo que se refleja en plásticos y metales: la lámpara de la cabina arriba y las luces de la pista al frente.
function cabina() {
  const s = new T.Scene(); s.background = new T.Color('#060607'); const luz = (c, w, h, x, y, z, f) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f), side: T.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); };
  luz('#fff4e6', 7, 3.6, -1.5, 9, -3, 7); luz('#8f6bff', 6, 1.4, -7, 3.6, -9, 7); luz('#ff5a4a', 6, 1.4, 7, 3.6, -9, 6); luz('#ffffff', 5, .5, 0, 4.4, -11, 9); luz('#dfe6f5', 8, 2.5, 0, 6, 10, .7); return s;
}
const pm = new T.PMREMGenerator(render); escena.environment = pm.fromScene(cabina(), .025).texture; escena.environmentIntensity = .75; pm.dispose();
const sol = new T.DirectionalLight('#fff3e4', 1.9); sol.position.set(-4, 12, -4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 7; sol.shadow.normalBias = .035; sol.shadow.bias = -.0004; sol.shadow.camera.near = 1; sol.shadow.camera.far = 40; escena.add(sol);
// Los dos bancos de la pista pegan de atrás, con el mismo color que en la gente. No proyectan sombra: son livianos.
const luzA = new T.DirectionalLight('#fff', 1), luzB = new T.DirectionalLight('#fff', 1); luzA.position.set(-9, 3.4, -9); luzB.position.set(9, 3.4, -9); escena.add(luzA, luzB);
// La vista de atrás queda a contraluz: la alumbra una linterna que acompaña a la cámara.
const linterna = new T.DirectionalLight('#fff3e4', 0); escena.add(linterna);
const mesa = new T.Mesh(new T.BoxGeometry(90, 1, 40), new T.MeshStandardMaterial({ color: '#070708', roughness: .42, metalness: .35 })); mesa.receiveShadow = true; escena.add(mesa);
const pista = crearPista($('#pista'), () => { sucio = true; });
// Hacia dónde mira cada esquina. La cabeza baja menos que la cámara: así la pista sigue a la vista al inclinarse sobre la consola.
// ABRE: la pista se ve con un lente más abierto que la consola, para que entren los puentes de luces.
const ABRE = new T.Vector3(1.4, 1.4, 1), rayos = [0, 1, 2, 3].map(() => new T.Vector3()), giroP = new T.Euler(0, 0, 0, 'YXZ'), ojo = new T.PerspectiveCamera();
function fondo(t) {
  if (modelo) { giroP.setFromQuaternion(camara.quaternion); ojo.projectionMatrixInverse.copy(camara.projectionMatrixInverse); giroP.x *= .3; giroP.z = 0; }
  else { ojo.fov = 46; ojo.aspect = innerWidth / innerHeight; ojo.updateProjectionMatrix(); giroP.set(-.04, 0, 0); }
  ojo.quaternion.setFromEuler(giroP); rayos.forEach((r, i) => r.set(i & 1 ? 1 : -1, i > 1 ? 1 : -1, .5).applyMatrix4(ojo.projectionMatrixInverse).multiply(ABRE).applyQuaternion(ojo.quaternion).normalize());
  // Para interpolar entre esquinas los rayos tienen que llegar al mismo plano.
  const f = new T.Vector3(0, 0, -1).applyQuaternion(ojo.quaternion); rayos.forEach((r) => r.divideScalar(r.dot(f)));
  const [a, b] = luces(t); luzA.color.setRGB(...a); luzB.color.setRGB(...b); luzA.intensity = luzB.intensity = 1.5; linterna.position.copy(camara.position); linterna.position.y += 1; linterna.intensity = 10 * Math.max(0, Math.min(1, -camara.position.z / 6)); pista.dibujar(t, rayos, foco);
}

// Espacio libre que dejan el panel y el encabezado
let libre = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1;
function medir() {
  const e = $('#escena'), g = getComputedStyle(document.body), n = (v) => parseFloat(g.getPropertyValue(v)) || 0; W = e.clientWidth; H = e.clientHeight;
  libre = { x: n('--izq') * (n('--izq') < 1 ? W : 1), y: n('--arr'), w: 0, h: 0 }; libre.w = W - libre.x - n('--der'); libre.h = H - libre.y - n('--aba') * (n('--aba') < 1 ? H : 1);
  render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(W, H, false); pista.medir(W, H); camara.aspect = W / H; camara.clearViewOffset();
  camara.setViewOffset(W, H, W / 2 - (libre.x + libre.w / 2), H / 2 - (libre.y + libre.h / 2), W, H); sucio = true;
}
// Busca la distancia y el centro justos para que esos puntos llenen el espacio libre, con cualquier ángulo.
const tmp = new T.PerspectiveCamera();
function ajustar(puntos, polar, giro, lleno, abajo) {
  Object.assign(tmp, { fov: camara.fov, aspect: W / H }); tmp.updateProjectionMatrix(); const meta = new T.Box3().setFromPoints(puntos).getCenter(new T.Vector3()), tan = Math.tan(camara.fov * Math.PI / 360), q = new T.Vector3(), der = new T.Vector3(Math.cos(giro), 0, -Math.sin(giro)), arr = new T.Vector3(); let d = 30;
  for (let i = 0; i < 30; i++) {
    tmp.position.setFromSphericalCoords(d, polar, giro).add(meta); tmp.lookAt(meta); tmp.updateMatrixWorld(); let a = 9, b = -9, c = 9, e = -9;
    for (const p of puntos) { q.copy(p).project(tmp); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); e = Math.max(e, q.y); }
    meta.addScaledVector(der, (a + b) / 2 * tan * tmp.aspect * d).addScaledVector(arr.set(0, 1, 0).applyQuaternion(tmp.quaternion), ((c + e) / 2 + abajo) * tan * d);
    d *= Math.max((b - a) / 2 * W / (libre.w * lleno), (e - c) / 2 * H / (libre.h * (lleno - abajo * H / libre.h)));
  }
  return { d, meta };
}
function encuadrar(v, ya = quieto) {
  // De entrada mirás la pista con la consola adelante; al elegir algo, te inclinás sobre ella.
  const todo = v === zonas[0].vista, atras = v.cara === 'atras', vertical = datos.H > datos.W * .7, polar = v.cara ? 1.24 : todo ? (vertical ? .74 : .92) : .5, giro = atras ? Math.PI : 0;
  const w = v.w / 200, puntos = [], x = modelo.px(v.x);
  if (v.cara) { const z = (atras ? -1 : 1) * datos.H / 200; for (const a of [-w, w]) for (const y of [.35, -datos.alto]) puntos.push(new T.Vector3(x + a, y, z)); }
  else if (todo) for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [.3, -datos.alto]) puntos.push(new T.Vector3(a * datos.W / 200, y, b * datos.H / 200));
  else for (const a of [-w, w]) for (const b of [-1, 1]) puntos.push(new T.Vector3(x + a, .1, modelo.pz(v.y) + b * v.h / 200));
  const { d, meta } = ajustar(puntos, polar, giro, .97, v.cara ? .1 : todo ? .3 : .1);
  const s = new T.Spherical().setFromVector3(camara.position.clone().sub(control.target)); let dg = giro - s.theta; dg = Math.atan2(Math.sin(dg), Math.cos(dg));
  viaje = { t0: performance.now(), dur: ya ? 1 : 800, de: { m: control.target.clone(), r: s.radius, f: s.phi, g: s.theta }, a: { m: meta, r: d, f: polar, g: s.theta + dg } }; sucio = true;
}
// Línea fina que une el control elegido con su texto.
const guia = $('#guia');
function trazarGuia() {
  const h = elegido && innerWidth > 760 && panel.querySelector('h2'); guia.style.opacity = h ? 1 : 0; if (!h) return;
  let mejor = null; for (const q of elegido.piezas) { q.toque.getWorldPosition(v); const e = v.clone().project(camara), x = (e.x + 1) / 2 * W, y = (1 - e.y) / 2 * H; if (!mejor || x > mejor.x) mejor = { x, y, b: v.clone().add(q.p.cara ? new T.Vector3(0, q.prof / 2 + .07, 0) : new T.Vector3(0, 0, -q.prof / 2 - .07)).project(camara) }; }
  const r = h.getBoundingClientRect(), ty = r.top + 18, bx = (mejor.b.x + 1) / 2 * W, by = (1 - mejor.b.y) / 2 * H, dy = Math.abs(ty - by), fin = r.left - 14, cx = Math.min(fin - 24, bx + dy * .5);
  guia.children[0].setAttribute('d', `M${bx} ${by}L${cx} ${ty}H${fin}`); guia.children[1].setAttribute('cx', bx); guia.children[1].setAttribute('cy', by);
}
const suave = (k) => 1 - (1 - k) ** 4;
function cortarDemo() { if (demo) { demo.c.piezas.forEach((q) => q.mover?.(0)); demo = null; render.shadowMap.needsUpdate = sucio = true; } }

// El ambiente va a unos 30 cuadros por segundo. Si el equipo no llega, se queda quieto y todo lo demás sigue andando.
let ultima = 0, lentos = 0, previo = 0, reloj = 40, foco = 1;
function cuadro(t) {
  requestAnimationFrame(cuadro); const paso = Math.min(200, t - previo); previo = t; if (moviendo && lentos < 60) lentos = Math.max(0, lentos + (paso > 48 ? 1 : -.4));
  const vivo = moviendo && lentos < 60, meta = elegido ? .5 : zona && modelo && zona !== zonas[0] ? .72 : 1; if (Math.abs(meta - foco) > .004) { foco = quieto ? meta : foco + (meta - foco) * Math.min(1, paso / 260); sucio = true; }
  if (vivo) { reloj += paso / 1000; if (t - ultima > 31) { ultima = t; sucio = true; } }
  if (!modelo) { if (sucio) { sucio = false; fondo(reloj); } return; }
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
  if (sucio) { sucio = false; fondo(reloj); render.render(escena, camara); trazarGuia(); }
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
lienzo.addEventListener('pointerup', (e) => { if (!baja || !modelo || Math.hypot(e.clientX - baja.x, e.clientY - baja.y) > 9 || e.timeStamp - baja.t > 600) return; baja = null; const c = buscar(e.offsetX, e.offsetY, e.pointerType === 'mouse' ? 16 : 26); if (c) elegir(c); });
lienzo.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || !modelo) return; const c = buscar(e.offsetX, e.offsetY, 8); lienzo.style.cursor = c ? 'pointer' : 'grab'; rozar(c); nombre.hidden = !c;
  if (c) { nombre.replaceChildren(c.nombre, ...(c.dice ? [crear('b', c.dice)] : [])); nombre.style.transform = `translate(${Math.min(e.offsetX + 16, W - nombre.offsetWidth - 12)}px,${Math.min(e.offsetY + 20, H - 50)}px)`; }
});
lienzo.addEventListener('pointerleave', () => { nombre.hidden = true; rozar(null); });
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !modelo) return; if (elegido) irZona(zona); else if (zona !== zonas[0]) irZona(zonas[0]); });
let espera; addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { if (!modelo) { pista.medir(innerWidth, innerHeight); sucio = true; return; } medir(); if (elegido) { const c = elegido; elegir(c); } else encuadrar(zona.vista, true); }, 120); });

// ---------- Inicio y cambio de consola ----------
for (const c of catalogo) {
  const li = crear('li'), a = crear('a'), i = crear('img'); a.href = '#' + c.id; 
  i.src = c.foto; i.alt = ''; li.style.setProperty('--w', c.ancho); a.append(i, crear('strong', c.nombre), crear('span', c.que)); li.append(a); $('#consolas').append(li);
}
$('#luces').onclick = () => { moviendo = !moviendo; ponerLuces(); };
function ponerLuces() { $('#luces').textContent = moviendo ? 'Frenar luces' : 'Mover luces'; lentos = 0; sucio = true; }
ponerLuces();

const letras = Promise.all([600, 700].map((p) => document.fonts.load(`${p} 20px "Mona Sans Variable"`))).catch(() => {});
let pedido = 0;
async function abrir() {
  const n = ++pedido, item = catalogo.find((c) => c.id === location.hash.slice(1));
  cortarDemo(); modelo?.soltar(); modelo = null; elegido = rozado = null; nombre.hidden = true; render.clear();
  document.body.classList.toggle('en-inicio', !item); document.title = item ? `${item.nombre}: cómo se usa` : 'Consolas DJ';
  if (!item) { panel.replaceChildren(); pista.medir(innerWidth, innerHeight); sucio = true; return; }
  const aviso = $('#espera'); aviso.textContent = 'Armando la consola…'; aviso.hidden = false; panel.replaceChildren(); $('#zonas').replaceChildren(); $('#modelo').textContent = item.nombre;
  let ficha; try { [ficha] = await Promise.all([item.cargar(), letras]); } catch { if (n === pedido) aviso.textContent = 'No se pudo cargar. Revisá la conexión y volvé a tocar la consola.'; return; }
  await new Promise((r) => setTimeout(r, 30)); if (n !== pedido) return;
  datos = normalizar(ficha.default); zonas = datos.zonas; conPartes = zonas.filter((z) => z.partes); zona = zonas[0];
  modelo = armar(datos, { anisotropia: Math.min(8, render.capabilities.getMaxAnisotropy()) });
  mesa.position.set(0, -datos.alto - .5, 20 - datos.H / 200 - 1.2); const m = Math.max(datos.W, datos.H) / 200 + 2.4; Object.assign(sol.shadow.camera, { left: -m, right: m, top: m, bottom: -m }); sol.shadow.camera.updateProjectionMatrix();
  escena.add(modelo.raiz); escena.updateMatrixWorld(true); render.shadowMap.needsUpdate = true;
  botonesZona(); pintarZona(); lista(); medir(); camara.position.set(0, 24, 14); control.target.set(0, 0, 0); encuadrar(zona.vista, true); aviso.hidden = true;
  if (import.meta.env.DEV) window.prueba = { modelo, camara, elegido: () => elegido?.id, quieta: () => !viaje, ancho: () => [W, H], dibujos: () => render.info.render.calls, foto };
}
// Solo para hornear las fotos del inicio (herramientas/hornear.cjs).
function foto() {
  mesa.visible = false;  const an = 900, al = Math.round(900 * Math.min(1.6, (datos.H * .84 + datos.alto * 62) / datos.W * 1.02)); render.setPixelRatio(1); render.setSize(an, al, false); camara.clearViewOffset(); camara.aspect = an / al; const a = .62, w = datos.W / 100, h = datos.H / 100, t = Math.tan(camara.fov * Math.PI / 360);
  const d = Math.max(w * 1.04 / (2 * t * camara.aspect), (h * Math.cos(a) + datos.alto * .6) * 1.03 / (2 * t)) + h * .3; camara.position.set(0, Math.cos(a) * d, Math.sin(a) * d); camara.lookAt(0, -datos.alto * .35, 0); camara.updateProjectionMatrix(); render.render(escena, camara); return lienzo.toDataURL('image/webp', .86);
}
addEventListener('hashchange', abrir); requestAnimationFrame(cuadro); abrir();
