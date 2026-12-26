// La pista de baile vista desde la cabina. La imagen (herramientas/pista.html) trae cada grupo de luces por
// separado: acá se tiñen y se mezclan, así la luz cambia de verdad sobre la gente con muy poco trabajo.
import atlas from './fondo/pista.webp';

const PALETA = [[.36, .13, 1], [1, .07, .05], [.95, .09, .42], [.12, .4, 1]]; // violeta, rojo, magenta, azul
const tono = (t, i, s) => { const n = PALETA.length, k = (t / s + i) % n, a = Math.floor(k), f = Math.min(1, Math.max(0, (k - a - .72) / .28)), e = f * f * (3 - 2 * f); return PALETA[a].map((v, c) => v + (PALETA[(a + 1) % n][c] - v) * e); };
// Los dos bancos de luces en un momento dado. También los usa la consola, para que reciba la misma luz.
export function luces(t) { const f = (k) => .78 + .22 * Math.sin(t * .8 + k); return [tono(t, 0, 11).map((v) => v * f(0)), tono(t, 1, 14).map((v) => v * f(2.4))]; }

const FRAG = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D atlas; uniform vec3 r00, r10, r01, r11, c0, c1; uniform float t, brillo;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float capa(vec2 u, float k) { u = clamp(u, vec2(.001), vec2(.999, .997)); float v = texture(atlas, vec2(u.x, (k + 1. - u.y) / 5.)).r; return v * v; }
void main() {
  vec3 d = mix(mix(r00, r10, q.x), mix(r01, r11, q.x), q.y); vec2 a = d.xy / max(-d.z, .02), u = (a - vec2(-1.19, -.6)) / vec2(2.38, 1.14);
  float cerca = clamp(-a.y * 3., .12, 1.), fila = floor(a.y * 14.), fas = n(vec2(a.x * (5. / cerca), fila * .0 + a.y * 6.)) * 6.28;
  float salto = abs(sin(t * 3.2 + fas * .35)) * (.6 + .4 * sin(t * .5 + fas)); vec2 w = vec2(sin(t * 1.6 + fas) * .0022, -salto * .0052) * cerca * 1.6 * smoothstep(.02, -.05, a.y);
  float gente = capa(u + w, 4.); vec2 b = u + w * smoothstep(0., .6, gente + .4);
  vec3 luz = capa(b, 0.) * 1.6 * c0 + capa(b, 1.) * 1.6 * c1 + capa(b, 2.) * 1.6 * vec3(1., .74, .55); float lamp = capa(u, 3.) * 12.;
  luz *= .82 + .36 * n(a * vec2(2.2, 3.) + vec2(t * .05, -t * .03));
  luz += lamp * (.35 * mix(c0, c1, smoothstep(-.5, .5, a.x)) + .22);
  // Haces que se mueven dentro del humo
  float humo = .55 + .75 * n(a * vec2(5., 4.) + vec2(t * .16, t * .05)) * n(a * 11. - vec2(t * .1, 0.));
  for (int i = 0; i < 11; i++) {
    bool lejos = i > 6; float k = float(lejos ? i - 7 : i), s = lejos ? .1364 : .2419; vec2 l = lejos ? vec2((k * 2. - 3.) * s, .221) : vec2((k - 3.) * s, .366);
    float g = sin(t * (.31 + .05 * k) + k * 1.9) * .62 + sin(t * .17 + k) * .2, on = smoothstep(-.25, .5, sin(t * .42 + k * 2.4)); vec2 e = a - l, dir = vec2(sin(g), -cos(g)); float y = dot(e, dir), x = dot(e, vec2(dir.y, -dir.x)), an = .008 + max(y, 0.) * .075;
    luz += (k < 3.5 ? c0 : c1) * step(0., y) * exp(-x * x / (an * an)) * .011 / (an + .012) * exp(-y * 2.6) * on * humo * (lejos ? .5 : 1.) * (1. - gente * .72);
  }
  // Fuera de lo que cubre la imagen es cabina: oscuridad
  float fuera = smoothstep(1.35, .95, abs(a.x)) * smoothstep(.75, .45, a.y) * smoothstep(-.62, -.4, a.y) * step(.02, -d.z);
  luz = luz * fuera * brillo + vec3(.006, .005, .008); luz *= .92; luz = luz * (2.51 * luz + .03) / (luz * (2.43 * luz + .59) + .14);
  luz = pow(clamp(luz, 0., 1.), vec3(1. / 2.2)); luz += (h(gl_FragCoord.xy + fract(t) * 61.) - .5) * .035; o = vec4(luz, 1.);
}`;

export function crearPista(lienzo, alCargar) {
  const g = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return { dibujar() {}, medir() {} };
  const p = g.createProgram(); for (const [t, f] of [[g.VERTEX_SHADER, '#version 300 es\nout vec2 q; void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(q * 2. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, FRAG]]) { const s = g.createShader(t); g.shaderSource(s, f); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(s)); g.attachShader(p, s); }
  g.linkProgram(p); g.useProgram(p); const u = new Proxy({}, { get: (o, k) => (o[k] ??= g.getUniformLocation(p, k)) }); let lista = false;
  const img = new Image(); img.src = atlas; img.decode().then(() => { g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, img); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); lista = true; lienzo.classList.add('lista'); alCargar(); }).catch(() => {});
  return {
    // Está fuera de foco: alcanza con menos resolución que la consola.
    medir(w, h) { const k = Math.min(1, 1100 / w) * .95; lienzo.width = Math.round(w * k); lienzo.height = Math.round(h * k); g.viewport(0, 0, lienzo.width, lienzo.height); },
    // rayos: hacia dónde mira cada esquina de la pantalla
    dibujar(t, rayos, brillo) { if (!lista) return; const [a, b] = luces(t); rayos.forEach((r, i) => g.uniform3f(u[['r00', 'r10', 'r01', 'r11'][i]], r.x, r.y, r.z)); g.uniform3fv(u.c0, a); g.uniform3fv(u.c1, b); g.uniform1f(u.t, t); g.uniform1f(u.brillo, brillo); g.drawArrays(g.TRIANGLES, 0, 3); },
  };
}
