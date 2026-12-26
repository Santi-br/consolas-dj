// Arma cualquier consola en 3D a partir de su archivo de datos (src/consolas/*.js).
import * as T from 'three';

// Pasa las medidas del dibujo de cada consola a puntos propios: 100 puntos = 1 unidad del 3D.
export function normalizar(d) {
  const { x: X, y: Y, w, h } = d.caja, k = d.ancho / w, LARGOS = ['r', 'w', 'h', 'l'];
  const pasar = (o) => { const n = { ...o }; if ('x' in n) n.x = (n.x - X) * k; if ('y' in n) n.y = (n.y - Y) * k; if (!n.cara || !('t' in n)) for (const c of LARGOS) if (c in n) n[c] *= k; return n; };
  return { ...d, W: d.ancho, H: h * k,
    zonas: d.zonas.map((z) => ({ ...z, vista: pasar(z.vista), partes: z.partes?.map((c) => ({ ...c, partes: c.partes.map(pasar) })) })),
    escritos: d.escritos.map(([t, x, y, tam, e]) => [t, (x - X) * k, (y - Y) * k, tam ? tam * k : d.letra || 7.5, e]),
    lineas: (d.lineas || []).map(([a, b, c, e, g]) => [(a - X) * k, (b - Y) * k, (c - X) * k, (e - Y) * k, Math.max(.8, g * k)]),
    escritosAtras: (d.escritosAtras || []).map(([t, x]) => [t, (x - X) * k]), escritosAdelante: (d.escritosAdelante || []).map(([t, x]) => [t, (x - X) * k]) };
}
const LETRA = '"Mona Sans Variable", sans-serif';
const LUCES = { verde: '#3fe07a', naranja: '#ffb054', azul: '#7cc0ff', rojo: '#ff4d5a', blanco: '#f4f3ef', ambar: '#ff9a1c' };

const mat = (color, roughness = .6, metalness = 0, extra) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function rectangulo(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
// Tecla con bordes suaves: apoyada en y = 0.
function tecla(w, h, alto, r, bisel = .015) {
  const g = new T.ExtrudeGeometry(rectangulo(w - bisel * 2, h - bisel * 2, r), { depth: alto - bisel, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, curveSegments: 10 });
  return g.rotateX(-Math.PI / 2);
}
function perillaGeo() {
  const s = new T.Shape(), n = 26, k = n * 6;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, r = .955 + .045 * Math.cos(a * n); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelSize: .07, bevelThickness: .07, bevelSegments: 3 }).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = 1 - .15 * Math.max(0, p.getY(i)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
  return g;
}
// Capuchón de fader: hundido en el medio para el dedo. `largo` va en el sentido del recorrido.
function capuchon(largo, ancho, vertical) {
  const b = .012, h = largo / 2 - b, s = new T.Shape([[-h, 0], [-h, .09], [-h * .74, .18], [-h * .5, .185], [-h * .16, .125], [h * .16, .125], [h * .5, .185], [h * .74, .18], [h, .09], [h, 0]].map(([a, y]) => new T.Vector2(a, y)));
  const g = new T.ExtrudeGeometry(s, { depth: ancho - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, -ancho / 2 + b); return vertical ? g.rotateY(Math.PI / 2) : g;
}
// Grano muy fino de la pintura: evita el aspecto de plástico liso.
function grano(repetir) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20; d.data.set([v, v, v, 255], i); }
  g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repetir); t.anisotropy = 4; return t;
}
// Sentido del surco en cada punto del disco: así el brillo gira con la luz, como en un plato real.
function surcos() {
  const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.atan2(y - n / 2 + .5, x - n / 2 + .5) + Math.PI / 2; d.set([(Math.cos(a) * .5 + .5) * 255, (Math.sin(a) * .5 + .5) * 255, 255, 255], (y * n + x) * 4); }
  const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function escribir(g, texto, x, y, tam = 7.5, estilo) {
  g.font = `${estilo === 'caja' ? 600 : 650} ${tam}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (estilo === 'caja') { const w = g.measureText(texto).width + 5; g.strokeStyle = '#8a8b8a'; g.lineWidth = .7; g.beginPath(); g.roundRect(x - w / 2, y - tam * .72, w, tam * 1.44, 1.5); g.stroke(); g.fillStyle = '#b7b7b3'; } else g.fillStyle = '#e9e8e4';
  g.fillText(texto, x, y + tam * .06);
}

// Piezas pegadas (los pads, por ejemplo) llevan un solo contorno.
function juntar(l) {
  if (l.length < 2) return l;
  const caja = (q) => [q.p.x - q.ancho * 50, q.p.x + q.ancho * 50, (q.p.y || 0) - q.prof * 50, (q.p.y || 0) + q.prof * 50], c = l.map(caja);
  const pegadas = c.every((a, i) => c.some((b, j) => i !== j && Math.max(a[0], b[0]) - Math.min(a[1], b[1]) < 16 && Math.max(a[2], b[2]) - Math.min(a[3], b[3]) < 16));
  if (!pegadas) return l;
  const x0 = Math.min(...c.map((a) => a[0])), x1 = Math.max(...c.map((a) => a[1])), y0 = Math.min(...c.map((a) => a[2])), y1 = Math.max(...c.map((a) => a[3])), q = l[0];
  return [{ ...q, ancho: (x1 - x0) / 100, prof: (y1 - y0) / 100, radio: .06, dx: ((x0 + x1) / 2 - q.p.x) / 100, dz: q.p.cara ? 0 : ((y0 + y1) / 2 - q.p.y) / 100 }];
}

// Pantallas: dibujo propio, sin copiar la interfaz de la marca.
function dibujoPantalla(g, w, h, tipo) {
  g.fillStyle = '#070912'; g.fillRect(0, 0, w, h);
  const ola = (y, alto, c, f) => { for (let x = 0; x < w; x += 4) { const t = x / w, a = alto * (.25 + .75 * Math.abs(Math.sin(t * f) * Math.cos(t * f * .37 + 1))) * (.55 + .45 * Math.abs(Math.sin(x * 12.9))); c.forEach((q, i) => { g.fillStyle = q; const b = a * (1 - i * .32); g.fillRect(x, y - b / 2, 3, b); }); } };
  if (tipo === 'fx') { g.fillStyle = '#35d6ff'; g.font = `700 ${h * .2}px ${LETRA}`; g.textAlign = 'center'; g.fillText('ECHO', w / 2, h * .32); g.fillStyle = '#fff'; g.font = `700 ${h * .26}px ${LETRA}`; g.fillText('124.0', w / 2, h * .64); g.fillStyle = '#ffd02e'; for (let i = 0; i < 5; i++) g.fillRect(w * (.12 + i * .155), h * .78, w * .12, h * .06); return; }
  ola(h * .3, h * .36, ['#2f7bff', '#ff9d2e', '#fff'], 34); ola(h * .66, h * .24, ['#ff3d8b', '#ffd02e', '#fff'], 27);
  g.fillStyle = '#ff3340'; g.fillRect(w / 2 - 2, h * .1, 4, h * .7); g.fillStyle = '#eaf2ff'; g.textAlign = 'left'; g.font = `700 ${h * .09}px ${LETRA}`; g.fillText('124.00', w * .04, h * .94); g.textAlign = 'right'; g.fillText('03:42', w * .96, h * .94);
}

export function armar(datos, { anisotropia = 8 } = {}) {
  const ALTO = datos.alto, W = datos.W, H = datos.H, S = Math.min(4, 4000 / Math.max(W, H)), px = (x) => (x - W / 2) / 100, pz = (y) => (y - H / 2) / 100, aw = W / 100 - .08, ad = H / 100 - .08;
  const raiz = new T.Group(), controles = [], tocables = [];
  const M = {
    cuerpo: mat('#17181a', .46, .25, { bumpMap: grano([3, 3]), bumpScale: .5 }), negro: mat('#0c0d0e', .42), goma: mat('#1b1c1e', .62), claro: mat('#c4c4c1', .42), gris: mat('#2b2c2f', .34, .5),
    linea: new T.MeshBasicMaterial({ color: '#ffffff' }), metal: mat('#d5d8da', .25, .9), oro: mat('#d9b04a', .3, .9), hueco: new T.MeshBasicMaterial({ color: '#050505' }),
  };
  const surco = surcos(), perillaG = perillaGeo(), cilindro = new T.CylinderGeometry(1, 1, 1, 48).translate(0, .5, 0), caja = new T.BoxGeometry(1, 1, 1);
  const malla = (g, m, padre, x = 0, y = 0, z = 0, s) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const zonas = datos.zonas.filter((z) => z.partes), todas = zonas.flatMap((z) => z.partes.flatMap((c) => c.partes)), deArriba = todas.filter((p) => !p.cara);

  // Cuerpo
  const cg = new T.ExtrudeGeometry(rectangulo(aw, ad, .16), { depth: ALTO - .08, bevelSize: .04, bevelThickness: .04, bevelSegments: 5, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, -ALTO + .04, 0);
  const cuerpo = malla(cg, M.cuerpo, raiz);

  // Tapa: todo lo escrito va en una sola imagen, incluidas las letras de los botones.
  const tapa = lienzo(Math.round(W * S), Math.round(H * S), (g) => {
    g.scale(S, S); g.fillStyle = '#17181a'; g.fillRect(0, 0, W, H);
    // Sombra de contacto debajo de cada pieza.
    g.save(); g.fillStyle = '#08090a'; g.shadowColor = 'rgb(0 0 0 / .85)';
    for (const p of deArriba) { if (p.t === 'borde' || p.t === 'nivel') continue; const v = p.t === 'vfader', f = v || p.t === 'hfader', w = p.r ? p.r : (f ? (v ? 5 : p.l) : p.w) / 2, h = p.r ? p.r : (f ? (v ? p.l : 5) : p.h) / 2; g.shadowBlur = (p.t === 'plato' ? 26 : 9) * S; g.shadowOffsetY = (p.t === 'plato' ? 7 : 2.5) * S; g.beginPath(); p.r ? g.arc(p.x, p.y, w, 0, 7) : g.roundRect(p.x - w, p.y - h, w * 2, h * 2, 3); g.fill(); }
    g.restore();
    for (const [a, b, c, d, w] of datos.lineas) { g.strokeStyle = w > 1 ? '#060707' : '#4c4d4f'; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    for (const p of deArriba) {
      if (p.t === 'perilla' && !p.lisa) { g.strokeStyle = '#8d8e8d'; g.lineWidth = 1; for (let i = 0; i <= 10; i++) { const a = (-225 + i * 27) * Math.PI / 180; g.beginPath(); g.moveTo(p.x + Math.cos(a) * (p.r + 1.5), p.y + Math.sin(a) * (p.r + 1.5)); g.lineTo(p.x + Math.cos(a) * (p.r + (i % 5 ? 3 : 4.5)), p.y + Math.sin(a) * (p.r + (i % 5 ? 3 : 4.5))); g.stroke(); } }
      if (p.t === 'vfader') { g.strokeStyle = '#6d6e6e'; g.lineWidth = .8; for (let i = 0; i <= 10; i++) { const y = p.y + (i / 10 - .5) * p.l * .92, w = Math.max(p.w * .5 - 2, 6) + (i % 5 ? 0 : 4); g.beginPath(); g.moveTo(p.x - w, y); g.lineTo(p.x + w, y); g.stroke(); } }
      if (p.t === 'hfader') { g.strokeStyle = '#6d6e6e'; for (const d of [-.42, 0, .42]) { g.beginPath(); g.moveTo(p.x + d * p.l, p.y - p.h / 2); g.lineTo(p.x + d * p.l, p.y + p.h / 2); g.stroke(); } }
      if (p.t === 'redondo' || p.t === 'rect') {
        const oscuro = !p.negro && (p.claro || !p.luz); g.fillStyle = oscuro ? '#c9c9c5' : p.lleno ? LUCES[p.luz] : '#17181a';
        g.beginPath(); p.r ? g.arc(p.x, p.y, p.r, 0, 7) : g.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); g.fill();
        g.fillStyle = oscuro || p.lleno ? '#1b1d1f' : p.luz || p.tinta ? LUCES[p.luz || p.tinta] : '#e9e8e4'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const l = p.texto || (p.signo ? [p.signo] : []), an = (p.r ? p.r * 1.55 : p.w * .84), al = p.r ? p.r * 1.3 : p.h * .72;
        let tam = Math.min(p.signo ? (p.r ? p.r * .8 : p.h * .62) : 12, al / Math.max(1, l.length)); g.font = `700 ${tam}px ${LETRA}`;
        const mayor = Math.max(1, ...l.map((s) => g.measureText(s).width)); if (mayor > an) tam *= an / mayor;
        g.font = `700 ${tam}px ${LETRA}`; l.forEach((s, i) => g.fillText(s, p.x, p.y + (i - (l.length - 1) / 2) * tam + .4));
      }
    }
    for (const e of datos.escritos) escribir(g, ...e);
  });
  tapa.anisotropy = anisotropia;
  const mTapa = new T.MeshStandardMaterial({ map: tapa, roughness: .5, metalness: .2, emissive: '#ffffff', emissiveMap: tapa, emissiveIntensity: .22, bumpMap: grano([W / 100 * 3, H / 100 * 3]), bumpScale: .5 });
  // Pone la imagen de la tapa sobre cualquier cara plana, según el lugar que ocupa.
  const sobreTapa = (forma, x, z) => { const g = new T.ShapeGeometry(forma, 14).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ((p.getX(i) + x) * 100 + W / 2) / W, 1 - ((p.getZ(i) + z) * 100 + H / 2) / H); return g; };
  malla(sobreTapa(rectangulo(aw, ad, .16), 0, 0), mTapa, raiz, 0, .002).castShadow = false;

  // Franjas de atrás y adelante
  const cara = (lado) => { const g = new T.Group(); g.position.set(0, -ALTO / 2, (lado === 'atras' ? -1 : 1) * (H / 200 - .04 + .045)); if (lado === 'atras') g.rotation.y = Math.PI; raiz.add(g); return g; };
  const caras = { atras: cara('atras'), adelante: cara('adelante') };
  for (const [lado, lista] of [['atras', datos.escritosAtras], ['adelante', datos.escritosAdelante]]) {
    const t = lienzo(2048, 160, (g) => { g.scale(2048 / W, 2048 / W); for (const [s, x] of lista) escribir(g, s, lado === 'atras' ? W - x : x, 80 / 2048 * W / 2, 8); });
    const o = malla(new T.PlaneGeometry(W / 100, 160 / 2048 * W / 100), new T.MeshBasicMaterial({ map: t, transparent: true }), caras[lado], 0, .28 - 80 / 2048 * W / 200 + .04, .004); o.castShadow = o.receiveShadow = false;
  }

  function pieza(p) {
    const g = new T.Group(); let ancho, prof, alto = .1, mover = null, radio = .05;
    if (p.cara) {
      caras[p.cara].add(g); g.position.set(p.cara === 'atras' ? -px(p.x) : px(p.x), -.08, 0);
      const plano = (geo, m, z, s) => { const o = malla(geo, m, g, 0, 0, z, s); o.rotation.x = Math.PI / 2; return o; };
      ancho = prof = .3;
      if (p.t === 'usb') { malla(caja, M.metal, g, 0, 0, .005, [.22, .1, .03]); malla(caja, M.hueco, g, 0, 0, .012, [.18, .06, .03]); malla(caja, M.gris, g, 0, 0, .014, [.12, .015, .03]); prof = .22; }
      if (p.t === 'deslizable') { malla(caja, M.hueco, g, 0, 0, .002, [.24, .11, .02]); const b = malla(caja, M.claro, g, .05, 0, .02, [.08, .08, .07]); mover = (k) => { b.position.x = .05 - .1 * k; }; prof = .22; ancho = .34; }
      if (p.t === 'rca') { plano(cilindro, mat(p.color, .5), 0, [.115, .08, .115]); plano(cilindro, M.metal, 0, [.075, .2, .075]); plano(cilindro, M.hueco, .002, [.035, .2, .035]); }
      if (p.t === 'jack') { const r = p.r / 100; plano(cilindro, M.metal, 0, [r, .04, r]); plano(cilindro, M.hueco, .002, [r * .62, .04, r * .62]); ancho = prof = Math.max(.24, r * 2.6); }
      if (p.t === 'perillita') { const o = plano(perillaG, M.goma, 0, [.09, .13, .09]); malla(caja, M.linea, o, .5, 1.08, 0, [.8, .04, .15]); mover = (k) => { o.rotation.y = k * 2; }; ancho = prof = .26; }
      if (p.t === 'ranura') { malla(caja, M.metal, g, 0, 0, .002, [.1, .17, .02]); malla(caja, M.hueco, g, 0, 0, .006, [.05, .12, .02]); ancho = .2; prof = .27; }
      if (p.t === 'usbb') { malla(caja, M.metal, g, 0, 0, .005, [.2, .19, .03]); malla(caja, M.hueco, g, 0, 0, .012, [.15, .14, .03]); malla(caja, M.gris, g, 0, 0, .016, [.08, .07, .03]); prof = .26; }
      if (p.t === 'xlr') { plano(cilindro, M.metal, 0, [.21, .05, .21]); plano(cilindro, M.hueco, .002, [.17, .05, .17]); for (const [a, b] of [[-.07, .03], [.07, .03], [0, -.07]]) malla(cilindro, M.metal, g, a, b, .01, [.022, .06, .022]).rotation.x = Math.PI / 2; ancho = prof = .46; }
      if (p.t === 'lan') { malla(caja, M.metal, g, 0, 0, .005, [.26, .22, .03]); malla(caja, M.hueco, g, 0, -.01, .012, [.19, .14, .03]); prof = .28; ancho = .32; }
      if (p.t === 'corriente') { malla(caja, M.negro, g, 0, 0, .01, [.52, .36, .04]); malla(caja, M.hueco, g, 0, 0, .02, [.4, .24, .04]); for (const a of [-.1, 0, .1]) malla(caja, M.metal, g, a, a ? -.03 : .04, .03, [.03, .08, .04]); ancho = .58; prof = .42; }
      if (p.t === 'encendido') { const b = malla(caja, M.claro, g, 0, 0, .03, [.24, .16, .08]); mover = (k) => { b.position.z = .03 - Math.max(0, k) * .03; }; prof = .24; ancho = .32; }
      if (p.t === 'tierra') { plano(perillaG, M.metal, 0, [.07, .12, .07]); ancho = prof = .22; }
      if (p.t === 'antena') { plano(cilindro, M.oro, 0, [.06, .1, .06]); malla(cilindro, M.negro, g, 0, 0, .12, [.045, .75, .045]); ancho = prof = .22; }
      radio = ['usb', 'usbb', 'lan', 'corriente', 'encendido', 'deslizable', 'ranura'].includes(p.t) ? .04 : 9;
    } else {
      raiz.add(g); const x = px(p.x), z = pz(p.y); g.position.set(x, 0, z);
      if (p.t === 'redondo' || p.t === 'rect' || p.t === 'pad') {
        const w = p.r ? p.r / 50 : p.w / 100, h = p.r ? w : p.h / 100, r = p.r ? w / 2 : p.t === 'pad' ? .045 : .025, a = p.t === 'pad' ? .075 : p.r > 20 ? .09 : .07;
        ancho = w; prof = h; alto = a; radio = r + .03;
        // filo: goma negra con los costados iluminados. lleno: se ilumina entero. linea: negro con una rayita de color. aro: 'gris', aro sin luz.
        const filo = p.t === 'pad' ? !p.linea : p.filo, luz = p.t === 'pad' ? p.color || LUCES.ambar : LUCES[p.luz] || '#ffffff', reposo = filo || p.lleno ? .85 : p.t === 'pad' ? .9 : p.luz ? .55 : .22;
        const m = filo || p.lleno ? mat('#3a2408', .5, 0, { emissive: luz, emissiveIntensity: reposo }) : p.t === 'pad' ? M.negro : p.claro || (!p.luz && !p.negro) ? M.claro : M.negro;
        if (p.r > 15 || p.t === 'pad' || p.luz) malla(tecla(w + .07, h + .07, .025, r + .035, .008), p.aro ? M.metal : p.luz && !filo && !p.lleno ? mat('#222', .5, 0, { emissive: luz, emissiveIntensity: .95 }) : M.negro, g);
        const t = new T.Group(); g.add(t); malla(tecla(w, h, a, r), m, t);
        let brillo = m;
        if (p.t === 'pad' && filo) malla(tecla(w - .085, h - .085, a + .008, .03), M.goma, t);
        if (p.linea) { brillo = mat('#111', .5, 0, { emissive: luz, emissiveIntensity: reposo }); malla(caja, brillo, t, 0, a, h * .2, [w * .72, .008, .024]); }
        if (p.t !== 'pad' && (!p.lleno || p.texto)) { const mm = mTapa.clone(); mm.emissiveIntensity = reposo; if (!filo) brillo = mm; else mm.emissiveIntensity = .5; const b = filo ? .05 : .03; malla(sobreTapa(rectangulo(w - b, h - b, p.r ? (w - b) / 2 : r), x, z), mm, t, 0, a + .003).castShadow = false; }
        mover = (k) => { const q = Math.max(0, k); t.position.y = -q * .045; brillo.emissiveIntensity = reposo + q * .8; };
      }
      if (p.t === 'perilla') {
        const r = p.r / 100; ancho = prof = r * 2; alto = r > .15 ? .25 : .22; radio = 9;
        malla(cilindro, M.negro, g, 0, 0, 0, [r, .05, r]);
        const t = malla(perillaG, M.goma, g, 0, .04, 0, [r * .78, alto - .06, r * .78]);
        malla(cilindro, M.gris, t, 0, 1.06, 0, [.66, .03, .66]);
        if (!p.lisa) { malla(caja, M.linea, t, 0, 1.085, -.47, [.1, .02, .72]); malla(caja, M.linea, t, 0, .72, -.885, [.1, .62, .05]).rotation.x = -.14; }
        mover = (k) => { t.rotation.y = -k * 2.1; };
      }
      if (p.t === 'vfader' || p.t === 'hfader') {
        const v = p.t === 'vfader', l = p.l / 100, w = p.w / 100, h = p.h / 100, corre = l / 2 * .8; ancho = v ? Math.max(w, .4) : l; prof = v ? l : h; alto = .26;
        malla(caja, M.hueco, g, 0, .004, 0, v ? [.06, .006, l] : [l, .006, .06]);
        const t = new T.Group(); g.add(t); malla(caja, M.metal, t, 0, .07, 0, v ? [.03, .14, .12] : [.12, .14, .03]);
        malla(capuchon(v ? h : w, v ? w : h, v), M.goma, t, 0, .09);
        malla(caja, M.linea, t, 0, .226, 0, v ? [w * .86, .006, .022] : [.022, .006, h * .86]);
        const base = p.pos || 0, poner = (k) => { t.position[v ? 'z' : 'x'] = k * corre; }; poner(base);
        mover = (k) => poner(base ? base - Math.abs(k) * base * 1.9 : k);
      }
      if (p.t === 'llave') { ancho = p.w / 100; prof = p.h / 100; malla(tecla(ancho, prof, .03, .03, .008), M.negro, g); const eje = p.vertical ? 'z' : 'x', c = Math.min(ancho, prof) * .72, b = malla(tecla(c, c, .1, .015), M.claro, g, 0, .02); mover = (k) => { b.position[eje] = k * (Math.max(ancho, prof) - c) * .42; }; radio = .04; }
      if (p.t === 'nivel') {
        const n = p.n || 5, H0 = (p.h || 95) / 100, paso = H0 / n; ancho = .1; prof = H0; alto = .03; const m = Array.from({ length: n }, (_, i) => i / n < .2 ? '#ff4050' : i / n < .4 ? '#ffc53c' : '#3fe07a').map((c, i) => { const mm = mat('#26302a', .5, 0, { emissive: c, emissiveIntensity: i / n >= .35 ? 1 : .05 }); malla(caja, mm, g, 0, .01, (i + .5) * paso - H0 / 2, [.055, .03, paso * .76]); return mm; });
        mover = (k) => m.forEach((mm, i) => { mm.emissiveIntensity = (n - 1 - i) / n <= .62 + k * .4 ? 1 : .05; });
      }
      if (p.t === 'pantalla' || p.t === 'tactil') {
        ancho = p.w / 100; prof = p.h / 100; alto = .06; radio = .05; malla(tecla(ancho + .1, prof + .1, .05, .05, .012), M.negro, g);
        const esc = Math.min(4, 1000 / p.w), t = lienzo(Math.round(p.w * esc), Math.round(p.h * esc), (c) => { if (p.t === 'tactil') { c.fillStyle = '#0b0d14'; c.fillRect(0, 0, 2000, 2000); c.fillStyle = '#35d6ff'; for (let i = 0; i < 24; i++) c.fillRect((i + .3) * p.w * esc / 24, p.h * esc * .4, p.w * esc / 60, p.h * esc * .2); } else dibujoPantalla(c, p.w * esc, p.h * esc, p.tipo); });
        const mm = new T.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: .95, roughness: .25 }); malla(new T.PlaneGeometry(ancho, prof).rotateX(-Math.PI / 2), mm, g, 0, .053).castShadow = false; mover = (k) => { mm.emissiveIntensity = .95 + Math.max(0, k) * .5; };
      }
      if (p.t === 'palanca') {
        ancho = p.w / 100; prof = p.h / 100; alto = .3; radio = .05; malla(tecla(ancho, prof, .04, .04, .01), M.negro, g); malla(caja, M.hueco, g, 0, .045, 0, [ancho * .7, .006, prof * .84]);
        const t = new T.Group(); g.add(t); malla(tecla(ancho * .78, prof * .3, .2, .03, .025), M.claro, t, 0, .05); malla(caja, M.negro, t, 0, .255, 0, [ancho * .45, .006, prof * .08]); mover = (k) => { t.position.z = k * prof * .26; t.rotation.x = k * .3; };
      }
      if (p.t === 'puerto') { ancho = p.w / 100; prof = p.h / 100; alto = .05; radio = .04; malla(tecla(ancho, prof, .035, .03, .008), M.gris, g); malla(caja, M.hueco, g, 0, .037, 0, [ancho * .8, .006, p.tipo === 'sd' ? prof * .3 : prof * .6]); if (p.tipo !== 'sd') malla(caja, M.claro, g, 0, .041, 0, [ancho * .5, .006, prof * .16]); }
      if (p.t === 'enchufe') { const r = p.r / 100; ancho = prof = r * 2; radio = 9; alto = .05; malla(cilindro, M.metal, g, 0, 0, 0, [r, .04, r]); malla(cilindro, M.hueco, g, 0, .002, 0, [r * .55, .04, r * .55]); }
      if (p.t === 'plato') {
        const R = p.r / 100; ancho = prof = R * 1.54; alto = .3; radio = 9;
        const disco = lienzo(1024, 1024, (c) => {
          const b = c.createConicGradient(.6, 512, 512); [['#2a2b2d', 0], ['#2a2b2d', 1]].forEach(([q, k]) => b.addColorStop(k, q));
          c.fillStyle = b; c.fillRect(0, 0, 1024, 1024); c.lineWidth = 1; for (let r = 190; r < 505; r += 5) { c.strokeStyle = r % 2 ? 'rgb(0 0 0/.34)' : 'rgb(255 255 255/.05)'; c.beginPath(); c.arc(512, 512, r, 0, 7); c.stroke(); }
          c.fillStyle = '#141516'; c.beginPath(); c.arc(512, 512, 176, 0, 7); c.fill(); c.strokeStyle = '#8b9397'; c.lineWidth = 5; c.stroke();
          c.fillStyle = '#eef1f1'; c.fillRect(506, 350, 12, 96);
          if (p.visor) { c.fillStyle = '#05070d'; c.beginPath(); c.arc(512, 512, 176, 0, 7); c.fill(); c.strokeStyle = '#35d6ff'; c.lineWidth = 14; c.beginPath(); c.arc(512, 512, 150, -1.57, 2.2); c.stroke(); c.fillStyle = '#fff'; c.font = `700 72px ${LETRA}`; c.textAlign = 'center'; c.fillText('124.0', 512, 536); }
        });
        const t = new T.Group(); g.add(t); malla(cilindro, M.gris, t, 0, .2, 0, [R * .78, .1, R * .78]);
        const d = malla(new T.CircleGeometry(R * .775, 72).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: disco, roughness: .4, metalness: .8, anisotropy: .85, anisotropyMap: surco, emissive: '#ffffff', emissiveMap: disco, emissiveIntensity: p.visor ? .25 : .06 }), t, 0, .302); d.castShadow = false;
        mover = (k) => { t.rotation.y = -k * 1.1; };
      }
      if (p.t === 'borde') {
        const R = p.r / 100; ancho = prof = R * 2; alto = .24; radio = 9; const t = new T.Group(); g.add(t);
        malla(new T.LatheGeometry([[R * .78, .25], [R * .84, .26], [R * .97, .2], [R * .985, .17], [R * .985, .02], [R, .01]].map(([a, b]) => new T.Vector2(a, b)).reverse(), 96), mat('#151617', .38, .3), t);
        const h = new T.InstancedMesh(new T.SphereGeometry(1, 16, 8), mat('#050606', .3), 24), o = new T.Object3D();
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; o.position.set(Math.cos(a) * R * .905, .226, Math.sin(a) * R * .905); o.rotation.set(0, -a, 0); o.scale.set(.065, .014, .125); o.updateMatrix(); h.setMatrixAt(i, o.matrix); } t.add(h);
        mover = (k) => { t.rotation.y = -k * .5; };
      }
    }
    return { g, p, ancho, prof, alto, radio, mover };
  }

  // Dos marcas con la misma forma: la elegida (blanca con resplandor, para distinguirse de las luces ámbar) y la que está bajo el cursor (blanca, más fina).
  const marcaDe = (color, grosor) => ({ m: new T.MeshBasicMaterial({ color, toneMapped: false }), grosor, grupo: raiz.add(new T.Group()).children.at(-1) }), elegida = marcaDe('#ffffff', .03), rozada = marcaDe('#f1f0ec', .018);
  for (const z of zonas) for (const def of z.partes) {
    const c = { ...def, zona: z, piezas: [] };
    for (const p of def.partes) {
      const q = pieza(p); c.piezas.push(q);
      // Zona para tocar: un poco más grande que la pieza.
      const toque = new T.Mesh(p.t === 'plato' || p.t === 'borde' ? cilindro : caja); toque.visible = false; toque.userData.control = c;
      if (p.t === 'plato' || p.t === 'borde') toque.scale.set(q.ancho / 2, q.alto, q.ancho / 2);
      else if (p.cara) toque.scale.set(q.ancho, q.prof, .3); else { toque.scale.set(q.ancho + .05, q.alto + .02, q.prof + .05); toque.position.y = (q.alto + .02) / 2; }
      q.g.add(toque); tocables.push(toque); q.toque = toque;
    }
    controles.push(c);
  }
  function trazar(c, { m, grosor: gr, grupo }) {
    grupo.traverse((o) => { o.geometry?.dispose(); if (o.material !== m) o.material?.dispose(); }); grupo.clear(); if (!c) return;
    for (const q of juntar(c.piezas)) {
      const e = .055, w = q.ancho + e * 2, h = q.prof + e * 2, r = q.radio > 5 ? w / 2 : q.radio + e;
      const s = rectangulo(w + gr * 2, h + gr * 2, r + gr); s.holes.push(rectangulo(w, h, r));
      const o = new T.Mesh(new T.ShapeGeometry(s, 40), m), v = new T.Vector3(); q.g.getWorldPosition(v); v.x += q.dx || 0; v.z += q.dz || 0;
      if (q.p.cara) { o.position.copy(v); o.position.z += q.p.cara === 'atras' ? -.02 : .02; if (q.p.cara === 'atras') o.rotation.y = Math.PI; }
      else { o.rotation.x = -Math.PI / 2; o.position.set(v.x, q.p.t === 'plato' ? .31 : .012, v.z); if (q.p.t === 'plato') o.scale.setScalar(.95); }
      grupo.add(o);
      // Resplandor: anillos cada vez más anchos y tenues, como luz sobre el panel.
      if (m === elegida.m) for (const [k, op] of [[.05, .3], [.11, .16], [.2, .09]]) { const f = rectangulo(w + gr * 2 + k * 2, h + gr * 2 + k * 2, r + gr + k); f.holes.push(rectangulo(w, h, r)); const b = new T.Mesh(new T.ShapeGeometry(f, 30), new T.MeshBasicMaterial({ color: '#e6ecff', transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); b.position.z = -.002; o.add(b); }
    }
  }
  function soltar() { raiz.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const t of ['map', 'emissiveMap', 'bumpMap', 'anisotropyMap']) m[t]?.dispose(); m.dispose(); } }); raiz.removeFromParent(); }
  return { raiz, controles, tocables, cuerpo, marcar: (c) => trazar(c, elegida), rozar: (c) => trazar(c, rozada), soltar, px, pz };
}
