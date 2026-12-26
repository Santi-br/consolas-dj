// Arma cualquier consola en 3D a partir de su archivo de datos (src/consolas/*.js).
import * as T from 'three';

export const ALTO = .83;
export const px = (x) => (x - 510) / 100, pz = (y) => (y - 295) / 100;
const S = 4; // nitidez de lo escrito sobre la consola
const LETRA = '"Archivo Variable", sans-serif';
const LUCES = { verde: '#3fe07a', naranja: '#ff9a2e', azul: '#58b7ff' };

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
  const s = new T.Shape(), n = 18, k = n * 6;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, r = .93 + .07 * Math.cos(a * n); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new T.ExtrudeGeometry(s, { depth: 1, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }).rotateX(-Math.PI / 2);
}

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function escribir(g, texto, x, y, tam = 7.5, estilo) {
  g.font = `${estilo === 'caja' ? 600 : 650} ${tam}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (estilo === 'caja') { const w = g.measureText(texto).width + 5; g.strokeStyle = '#a9b0b3'; g.lineWidth = .7; g.beginPath(); g.roundRect(x - w / 2, y - tam * .72, w, tam * 1.44, 1.5); g.stroke(); g.fillStyle = '#c3c9cb'; } else g.fillStyle = '#f1f3f3';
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

export function armar(datos, { anisotropia = 8 } = {}) {
  const raiz = new T.Group(), controles = [], tocables = [];
  const M = {
    cuerpo: mat('#1c1e20', .55), negro: mat('#121314', .5), goma: mat('#26282b', .82), claro: mat('#c9cdcf', .4), gris: mat('#3a3d41', .5),
    linea: new T.MeshBasicMaterial({ color: '#ffffff' }), metal: mat('#d5d8da', .25, .9), oro: mat('#d9b04a', .3, .9), hueco: new T.MeshBasicMaterial({ color: '#050505' }),
  };
  const perillaG = perillaGeo(), cilindro = new T.CylinderGeometry(1, 1, 1, 48).translate(0, .5, 0), caja = new T.BoxGeometry(1, 1, 1);
  const malla = (g, m, padre, x = 0, y = 0, z = 0, s) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const zonas = datos.zonas.filter((z) => z.partes), todas = zonas.flatMap((z) => z.partes.flatMap((c) => c.partes)), deArriba = todas.filter((p) => !p.cara);

  // Cuerpo
  const cg = new T.ExtrudeGeometry(rectangulo(10.12, 5.56, .16), { depth: ALTO - .08, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, -ALTO + .04, 0);
  const cuerpo = malla(cg, M.cuerpo, raiz);

  // Tapa: todo lo escrito va en una sola imagen, incluidas las letras de los botones.
  const tapa = lienzo(1020 * S, 564 * S, (g) => {
    g.scale(S, S); g.translate(0, -13); g.fillStyle = '#1f2123'; g.fillRect(0, 0, 1020, 600);
    for (const [a, b, c, d, w] of datos.lineas) { g.strokeStyle = w > 1 ? '#0c0d0e' : '#5d6468'; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    for (const p of deArriba) {
      if (p.t === 'perilla' && !p.lisa) { g.strokeStyle = '#99a1a5'; g.lineWidth = 1; for (let i = 0; i <= 10; i++) { const a = (-225 + i * 27) * Math.PI / 180; g.beginPath(); g.moveTo(p.x + Math.cos(a) * (p.r + 1.5), p.y + Math.sin(a) * (p.r + 1.5)); g.lineTo(p.x + Math.cos(a) * (p.r + (i % 5 ? 3 : 4.5)), p.y + Math.sin(a) * (p.r + (i % 5 ? 3 : 4.5))); g.stroke(); } }
      if (p.t === 'vfader') { g.strokeStyle = '#848c90'; g.lineWidth = .8; for (let i = 0; i <= 10; i++) { const y = p.y + (i / 10 - .5) * p.l * .92, w = i % 5 ? 15 : 20; g.beginPath(); g.moveTo(p.x - w, y); g.lineTo(p.x + w, y); g.stroke(); } }
      if (p.t === 'hfader') { g.strokeStyle = '#848c90'; for (const d of [-.42, 0, .42]) { g.beginPath(); g.moveTo(p.x + d * p.l, p.y - 22); g.lineTo(p.x + d * p.l, p.y + 22); g.stroke(); } }
      if (p.t === 'redondo' || p.t === 'rect') {
        const oscuro = !p.negro && (p.claro || !p.luz); g.fillStyle = oscuro ? '#cfd3d5' : '#17181a';
        g.beginPath(); p.r ? g.arc(p.x, p.y, p.r, 0, 7) : g.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); g.fill();
        g.fillStyle = oscuro ? '#1b1d1f' : p.luz ? LUCES[p.luz] : '#f1f3f3'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const l = p.texto || (p.signo ? [p.signo] : []), tam = p.signo ? (p.r ? Math.min(p.r * .8, 12) : 7) : p.r ? (l.length > 1 ? 6 : 12) : p.w > 36 ? 5.7 : 8;
        g.font = `700 ${tam}px ${LETRA}`; l.forEach((s, i) => g.fillText(s, p.x, p.y + (i - (l.length - 1) / 2) * tam + .4));
      }
    }
    for (const e of datos.escritos) escribir(g, ...e);
  });
  tapa.anisotropy = anisotropia;
  const mTapa = new T.MeshStandardMaterial({ map: tapa, roughness: .62 });
  // Pone la imagen de la tapa sobre cualquier cara plana, según el lugar que ocupa.
  const sobreTapa = (forma, x, z) => { const g = new T.ShapeGeometry(forma, 14).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + x + 5.1) / 10.2, 1 - (p.getZ(i) + z + 2.82) / 5.64); return g; };
  malla(sobreTapa(rectangulo(10.12, 5.56, .16), 0, 0), mTapa, raiz, 0, .002).castShadow = false;

  // Franjas de atrás y adelante
  const cara = (lado) => { const g = new T.Group(); g.position.set(0, -ALTO / 2, lado === 'atras' ? -2.825 : 2.825); if (lado === 'atras') g.rotation.y = Math.PI; raiz.add(g); return g; };
  const caras = { atras: cara('atras'), adelante: cara('adelante') };
  for (const [lado, lista] of [['atras', datos.escritosAtras], ['adelante', datos.escritosAdelante]]) {
    const t = lienzo(2040, 160, (g) => { g.scale(2, 2); for (const [s, x] of lista) escribir(g, s, lado === 'atras' ? 1020 - x : x, 13, 8); });
    const o = malla(new T.PlaneGeometry(10.2, .8), new T.MeshBasicMaterial({ map: t, transparent: true }), caras[lado], 0, 0, .004); o.castShadow = o.receiveShadow = false;
  }

  const animables = [];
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
      radio = p.t === 'usb' || p.t === 'deslizable' || p.t === 'ranura' ? .04 : 9;
    } else {
      raiz.add(g); const x = px(p.x), z = pz(p.y); g.position.set(x, 0, z);
      if (p.t === 'redondo' || p.t === 'rect' || p.t === 'pad') {
        const w = p.r ? p.r / 50 : p.w / 100, h = p.r ? w : p.h / 100, r = p.r ? w / 2 : p.t === 'pad' ? .045 : .025, a = p.t === 'pad' ? .075 : p.r > 20 ? .09 : .07;
        ancho = w; prof = h; alto = a; radio = r + .03;
        const luz = p.t === 'pad' ? '#ff7a3c' : LUCES[p.luz] || '#ffffff';
        const m = p.t === 'pad' ? mat('#2c2e31', .8, 0, { emissive: luz, emissiveIntensity: 0 }) : p.claro || (!p.luz && !p.negro) ? M.claro : M.negro;
        if (p.r > 15 || p.t === 'pad') malla(tecla(w + .07, h + .07, .025, r + .035, .008), p.luz ? mat('#222', .5, 0, { emissive: luz, emissiveIntensity: .55 }) : M.negro, g);
        const t = new T.Group(); g.add(t); malla(tecla(w, h, a, r), m, t);
        let brillo = p.t === 'pad' ? m : null;
        if (p.t !== 'pad') { const mm = mTapa.clone(); mm.emissive.set(luz); mm.emissiveIntensity = 0; brillo = mm; malla(sobreTapa(rectangulo(w - .03, h - .03, r), x, z), mm, t, 0, a + .003).castShadow = false; }
        mover = (k) => { const q = Math.max(0, k); t.position.y = -q * .045; brillo.emissiveIntensity = q * (p.t === 'pad' ? 1 : .45); };
      }
      if (p.t === 'perilla') {
        const r = p.r / 100; ancho = prof = r * 2; alto = r > .15 ? .25 : .22; radio = 9;
        malla(cilindro, M.negro, g, 0, 0, 0, [r, .05, r]);
        const t = malla(perillaG, M.goma, g, 0, .04, 0, [r * .78, alto - .06, r * .78]);
        malla(cilindro, M.gris, t, 0, 1.08, 0, [.72, .015, .72]);
        if (!p.lisa) malla(caja, M.linea, t, 0, 1.1, -.52, [.13, .03, .85]);
        mover = (k) => { t.rotation.y = -k * 2.1; };
      }
      if (p.t === 'vfader' || p.t === 'hfader') {
        const v = p.t === 'vfader', l = p.l / 100, w = p.w / 100, h = p.h / 100, corre = l / 2 * .8; ancho = v ? Math.max(w, .4) : l; prof = v ? l : h; alto = .26;
        malla(caja, M.hueco, g, 0, .004, 0, v ? [.06, .006, l] : [l, .006, .06]);
        const t = new T.Group(); g.add(t); malla(caja, M.metal, t, 0, .07, 0, v ? [.03, .14, .12] : [.12, .14, .03]);
        malla(tecla(w, h, .16, .03, .03), M.goma, t, 0, .1);
        malla(caja, M.linea, t, 0, .275, 0, v ? [w * .86, .006, .022] : [.022, .006, h * .86]);
        const base = p.pos || 0, poner = (k) => { t.position[v ? 'z' : 'x'] = k * corre; }; poner(base);
        mover = (k) => poner(base ? base - Math.abs(k) * base * 1.9 : k);
      }
      if (p.t === 'llave') { ancho = p.w / 100; prof = p.h / 100; malla(tecla(ancho, prof, .03, .03, .008), M.negro, g); const b = malla(tecla(.12, .13, .1, .015), M.claro, g, 0, .02); mover = (k) => { b.position.x = k * .11; }; radio = .04; }
      if (p.t === 'nivel') {
        ancho = .1; prof = .95; alto = .03; const m = ['#ff5a3c', '#ffb13c', '#4fe08a', '#4fe08a', '#4fe08a'].map((c, i) => { const mm = mat('#26302a', .5, 0, { emissive: c, emissiveIntensity: i > 2 ? .9 : .04 }); malla(caja, mm, g, 0, .01, -.36 + i * .18, [.055, .03, .14]); return mm; });
        mover = (k) => m.forEach((mm, i) => { mm.emissiveIntensity = (4 - i) / 5 <= .45 + k * .5 ? .9 : .04; });
      }
      if (p.t === 'plato') {
        const R = p.r / 100; ancho = prof = R * 1.54; alto = .3; radio = 9;
        const disco = lienzo(1024, 1024, (c) => {
          const b = c.createConicGradient(.6, 512, 512); [['#2b2e31', 0], ['#474c50', .12], ['#26282b', .27], ['#2d3033', .5], ['#4a4f53', .62], ['#26282b', .78], ['#2b2e31', 1]].forEach(([q, k]) => b.addColorStop(k, q));
          c.fillStyle = b; c.fillRect(0, 0, 1024, 1024); c.lineWidth = 1; for (let r = 190; r < 505; r += 5) { c.strokeStyle = r % 2 ? 'rgb(0 0 0/.22)' : 'rgb(255 255 255/.05)'; c.beginPath(); c.arc(512, 512, r, 0, 7); c.stroke(); }
          c.fillStyle = '#141516'; c.beginPath(); c.arc(512, 512, 176, 0, 7); c.fill(); c.strokeStyle = '#8b9397'; c.lineWidth = 5; c.stroke();
          c.fillStyle = '#eef1f1'; c.fillRect(506, 350, 12, 96);
        });
        const t = new T.Group(); g.add(t); malla(cilindro, M.gris, t, 0, .2, 0, [R * .78, .1, R * .78]);
        const d = malla(new T.CircleGeometry(R * .775, 72).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: disco, roughness: .42, metalness: .35 }), t, 0, .302); d.castShadow = false;
        mover = (k) => { t.rotation.y = -k * 1.1; };
      }
      if (p.t === 'borde') {
        const R = p.r / 100; ancho = prof = R * 2; alto = .24; radio = 9; const t = new T.Group(); g.add(t);
        malla(new T.LatheGeometry([[R * .78, .25], [R * .84, .26], [R * .97, .2], [R * .985, .17], [R * .985, .02], [R, .01]].map(([a, b]) => new T.Vector2(a, b)).reverse(), 96), mat('#202225', .5), t);
        const h = new T.InstancedMesh(new T.SphereGeometry(1, 16, 8), mat('#0f1011', .45), 24), o = new T.Object3D();
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; o.position.set(Math.cos(a) * R * .905, .226, Math.sin(a) * R * .905); o.rotation.set(0, -a, 0); o.scale.set(.065, .014, .125); o.updateMatrix(); h.setMatrixAt(i, o.matrix); } t.add(h);
        mover = (k) => { t.rotation.y = -k * .5; };
      }
    }
    return { g, p, ancho, prof, alto, radio, mover };
  }

  const mMarca = new T.MeshBasicMaterial({ color: '#ff5a1f' }), marcas = new T.Group(); raiz.add(marcas);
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
  function marcar(c) {
    marcas.children.forEach((o) => o.geometry.dispose()); marcas.clear(); if (!c) return;
    for (const q of juntar(c.piezas)) {
      const e = .055, gr = .035, w = q.ancho + e * 2, h = q.prof + e * 2, r = q.radio > 5 ? w / 2 : q.radio + e;
      const s = rectangulo(w + gr * 2, h + gr * 2, r + gr); s.holes.push(rectangulo(w, h, r));
      const o = new T.Mesh(new T.ShapeGeometry(s, 40), mMarca), v = new T.Vector3(); q.g.getWorldPosition(v); v.x += q.dx || 0; v.z += q.dz || 0;
      if (q.p.cara) { o.position.copy(v); o.position.z += q.p.cara === 'atras' ? -.012 : .012; if (q.p.cara === 'atras') o.rotation.y = Math.PI; }
      else { o.rotation.x = -Math.PI / 2; o.position.set(v.x, q.p.t === 'plato' ? .31 : .012, v.z); if (q.p.t === 'plato') o.scale.setScalar(.95); }
      marcas.add(o);
    }
  }
  return { raiz, controles, tocables, cuerpo, marcar, animables };
}
