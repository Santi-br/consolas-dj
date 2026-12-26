// DDJ-REV1. Medidas en píxeles del dibujo del manual (pág. 7); src/modelo.js las convierte.
// Funciones contrastadas con el manual oficial (págs. 7 a 20 y 37 a 42), con Serato DJ Lite.
// `consejo` no sale del manual: es práctica general de DJ.
const COLORES = ['#ff3d5a', '#ff9d2e', '#3d8bff', '#ffe04a', '#3de07a', '#35d6ff', '#b061ff', '#ff5ad0'];

const deck = (n) => {
  const dx = n === 1 ? 0 : 612, id = (s) => `d${n}-${s}`, X = (x) => x + dx, otro = n === 1 ? 3 : 4;
  return [
    { id: id('tempo'), nombre: 'Tempo', dice: null, partes: [{ t: 'hfader', x: X(315), y: 473, l: 112, w: 32, h: 30, pos: 0 }],
      para: 'Cambia la velocidad del tema para que los dos vayan al mismo ritmo. Acá está acostado y arriba del plato, como en una bandeja girada para hacer scratch.',
      como: ['Hacia la derecha (+) va más rápido.', 'Hacia la izquierda (−) va más lento.', 'En el medio (0) queda la velocidad original.'],
      consejo: 'Al estar lejos de las manos, es difícil moverlo sin querer mientras hacés scratch.' },
    { id: id('deck'), nombre: 'Cambiar de deck', dice: 'DECK', partes: [{ t: 'redondo', x: n === 1 ? 199 : 1042, y: 521, r: 9, luz: 'blanco', texto: [String(otro)] }],
      para: `Pasa este lado de la consola del deck ${n} al ${otro}, para manejar más de dos temas.`,
      como: [`Tocalo para pasar del ${n} al ${otro} y volver.`, 'Mantenelo apretado un segundo para cambiar cuánto alcanza el tempo: 8%, 16% o 50%.'],
      shift: 'Prende o apaga el modo Vinyl, que es el que deja hacer scratch con el plato.' },
    { id: id('loop'), nombre: 'Loop automático', dice: 'AUTO LOOP', partes: [{ t: 'rect', x: X(262), y: 521, w: 26, h: 12, luz: 'verde', signo: '▬' }],
      para: 'Arma un loop solo: un pedacito del tema que se repite sin cortarse.',
      como: ['Tocalo con el tema sonando y empieza a repetir.', 'Tocalo de nuevo para salir y que el tema siga.'],
      shift: 'Vuelve al último loop que armaste.', consejo: 'Sirve para alargar una base y tener más tiempo para hacer scratch arriba.' },
    { id: id('largo'), nombre: 'Largo del loop', dice: '1/2X · 2X', partes: [{ t: 'rect', x: X(301), y: 521, w: 13, h: 12, claro: true }, { t: 'rect', x: X(327), y: 521, w: 13, h: 12, claro: true }],
      para: 'Hacen el loop más corto o más largo.', como: ['1/2X lo acorta a la mitad.', '2X lo alarga al doble.'],
      shift: 'Marcan el loop a mano: 1/2X pone la entrada (IN) y 2X la salida (OUT). Con el loop sonando, se corrigen girando el plato.' },
    { id: id('sync'), nombre: 'Sincronizar', dice: 'SYNC', partes: [{ t: 'rect', x: X(367), y: 521, w: 26, h: 12, luz: 'azul', signo: '▬' }],
      para: 'Pone este tema al mismo tempo que el otro.', como: ['Tocalo y el programa iguala la velocidad.'], shift: 'Apaga la sincronización.',
      consejo: 'Escuchá igual con auriculares antes de subir el tema: si está mal analizado, no va a coincidir.' },
    { id: id('plato'), nombre: 'Plato, parte de arriba', dice: null, partes: [{ t: 'plato', x: X(315), y: 695, r: 142 }],
      para: 'Es tu vinilo. Apoyás la mano y mueve el sonido para adelante y para atrás: con esto se hace scratch.',
      como: ['Con el modo Vinyl prendido, apoyá la mano y mové.', 'Soltalo y el tema sigue sonando.', 'Con Vinyl apagado, funciona igual que el borde.'],
      shift: 'Girándolo, avanza o retrocede rápido por el tema.', consejo: 'Buscá el sonido justo con el tema en pausa y marcalo con un hot cue, así volvés siempre al mismo lugar.' },
    { id: id('borde'), nombre: 'Plato, borde', dice: null, partes: [{ t: 'borde', x: X(315), y: 695, r: 142 }],
      para: 'Acelera o frena el tema un poquito mientras lo girás, para emparejar los golpes.',
      como: ['Hacia la derecha lo empuja, si viene atrasado.', 'Hacia la izquierda lo frena, si viene adelantado.'], consejo: 'Con toques cortitos alcanza.' },
    { id: id('cue'), nombre: 'Punto de partida', dice: 'CUE', partes: [{ t: 'rect', x: X(380), y: 854, w: 26, h: 12, luz: 'naranja', texto: ['CUE'] }],
      para: 'Marca un punto de largada y te devuelve ahí.',
      como: ['Con el tema en pausa, tocalo para marcar el punto.', 'Con el tema sonando, tocalo y vuelve ahí en pausa.', 'Ya parado en el punto, mantenelo apretado: suena hasta que lo soltás.'],
      shift: 'Vuelve al principio del tema. Si ya estabas en el principio, carga el tema anterior de la lista.' },
    { id: id('play'), nombre: 'Play y pausa', dice: null, partes: [{ t: 'redondo', x: X(436), y: 842, r: 19, luz: 'verde', signo: '▶❙❙' }],
      para: 'Arranca el tema o lo pone en pausa.', como: ['Tocalo para arrancar.', 'Tocalo de nuevo para pausar.'], shift: 'Vuelve al punto marcado con CUE y sigue sonando desde ahí.' },
    n === 1 ? { id: 'auris-nivel', nombre: 'Volumen de auriculares', dice: 'LEVEL', partes: [{ t: 'perilla', x: 199, y: 473, r: 13 }], para: 'Sube o baja solo tus auriculares.', como: ['Empezá bajo y subí lo justo.'] }
      : { id: 'master', nombre: 'Volumen general', dice: 'MASTER LEVEL', partes: [{ t: 'perilla', x: 1042, y: 473, r: 13 }], para: 'Maneja el volumen de todo lo que sale por los parlantes.', como: ['Prendé los parlantes con esto en el mínimo y subí de a poco.'] },
  ];
};

const par = (id, x1, y, r, extra) => ({ id, partes: [{ t: 'perilla', x: x1, y, r }, { t: 'perilla', x: 1241 - x1, y, r }], ...extra });
const cuatro = [491, 526, 561, 596], ocho = [...cuatro, ...cuatro.map((x) => x + 154)];

const mezclador = [
  { id: 'load', nombre: 'Cargar tema', dice: 'LOAD', partes: [{ t: 'rect', x: 555, y: 474, w: 26, h: 12, claro: true }, { t: 'rect', x: 686, y: 474, w: 26, h: 12, claro: true }],
    para: 'Pasa el tema elegido en la lista al deck de ese lado.', como: ['Elegí un tema con la perilla del medio y tocá LOAD.', 'Con dos toques copia el tema que suena en el otro deck, en el mismo punto.'],
    shift: 'Ordena la lista: el izquierdo por BPM y el derecho por artista.' },
  { id: 'buscar', nombre: 'Buscar temas', dice: null, partes: [{ t: 'perilla', x: 620, y: 474, r: 18, lisa: true }],
    para: 'Recorre tu música sin tocar la compu.', como: ['Girala para subir o bajar por la lista.', 'Apretala para pasar de las cajas de discos (crates) a los temas.'], shift: 'Apretándola, abre o cierra las cajas que están adentro de otra, o vuelve para atrás.' },
  par('trim', 438, 474, 13, { nombre: 'Volumen de entrada', dice: 'TRIM', para: 'Ajusta el volumen de cada tema antes del fader, porque no todos vienen igual de fuertes.', como: ['Mirá las luces de nivel en la parte más fuerte del tema.', 'Subí o bajá hasta que los dos queden parejos.'] }),
  par('hi', 491, 474, 13, { nombre: 'Agudos', dice: 'HI', para: 'Sube o baja los agudos: platillos, hi-hats y brillo.', como: ['En el medio, el sonido queda como es.', 'Hacia MIN baja y hacia MAX sube.'] }),
  par('mid', 491, 521, 13, { nombre: 'Medios', dice: 'MID', para: 'Sube o baja los medios: casi todas las voces e instrumentos.', como: ['En el medio, el sonido queda como es.', 'Hacia MIN baja y hacia MAX sube.'], consejo: 'Para que un scratch se entienda, bajá un poco los medios del tema de abajo.' }),
  par('low', 491, 569, 13, { nombre: 'Graves', dice: 'LOW', para: 'Sube o baja los graves: el bombo y el bajo.', como: ['En el medio, el sonido queda como es.', 'Hacia MIN baja y hacia MAX sube.'], consejo: 'Al mezclar, dejá los graves de un solo tema a la vez.' }),
  par('filter', 438, 521, 13, { nombre: 'Filtro', dice: 'FILTER', para: 'Va sacando partes del sonido con una sola perilla.', como: ['En el medio no hace nada.', 'Hacia LPF se van los agudos y queda apagado.', 'Hacia HPF se van los graves y queda finito.'], consejo: 'Acordate de volver al medio cuando terminás.' }),
  { id: 'modos', nombre: 'Modos de los pads', dice: 'HOT CUE · AUTO LOOP · TRACKING · SAMPLER', partes: ocho.map((x, i) => ({ t: 'rect', x, y: 616, w: 28, h: 11, negro: true, texto: [['HOT CUE', 'AUTO LOOP', 'TRACKING', 'SAMPLER'][i % 4]] })),
    para: 'Eligen qué hacen los 8 pads de cada lado.',
    como: ['HOT CUE: guardar puntos del tema y saltar a ellos.', 'AUTO LOOP: loops de distinto largo.', 'TRACKING: la consola corta el sonido sola mientras vos movés el plato, y sale un scratch.', 'SAMPLER: disparar sonidos sueltos.'],
    shift: 'Abren otros modos: Beat Jump y Roll (con Serato DJ Pro), Trans (corta el sonido al ritmo) y Scratch Bank (carga sonidos para scratchear).',
    consejo: 'TRACKING está bueno para practicar la mano del plato antes de sumar el crossfader.' },
  { id: 'pads', nombre: 'Los pads', dice: null, partes: [646, 681].flatMap((y, f) => ocho.map((x, i) => ({ t: 'pad', x, y, w: 28, h: 26, color: COLORES[(i % 4) + f * 4] }))),
    para: 'Son botones para tocar con los dedos. Los 8 de la izquierda son del deck 1 y los 8 de la derecha, del 2.',
    como: ['En HOT CUE, los 4 de arriba guardan puntos: el primer toque lo guarda y el siguiente salta ahí.', 'Los 4 de abajo van al tema anterior, buscan para atrás, para adelante, y el último toca el tema al revés mientras lo apretás.', 'En AUTO LOOP, los de arriba arman loops de 1, 2, 4 y 8 golpes.', 'En TRACKING, los pads 1 a 6 eligen el corte, el 7 lo hace más lento y el 8 más rápido. Antes tenés que guardar un hot cue.', 'En SAMPLER, los de arriba disparan sonidos.'],
    shift: 'En HOT CUE borra el punto guardado. En SAMPLER frena el sonido.' },
  { id: 'faders', nombre: 'Volumen de cada canal', dice: null, partes: [{ t: 'vfader', x: 547, y: 764, l: 80, w: 38, h: 17, pos: .85 }, { t: 'vfader', x: 694, y: 764, l: 80, w: 38, h: 17, pos: .85 }],
    para: 'Suben y bajan el volumen de cada deck.', como: ['Arriba suena a pleno y abajo no suena.'], shift: 'Al subirlo, el tema arranca solo desde el punto de CUE. Al bajarlo, vuelve a ese punto.' },
  { id: 'niveles', nombre: 'Luces de nivel', dice: null, partes: [{ t: 'nivel', x: 580, y: 765, h: 76, n: 5 }, { t: 'nivel', x: 661, y: 765, h: 76, n: 5 }],
    para: 'Muestran qué tan fuerte entra cada canal, antes de pasar por el fader.', como: ['Usalas para emparejar los temas con el TRIM.'] },
  { id: 'cue-master', nombre: 'Escuchar la salida', dice: 'MASTER', partes: [{ t: 'rect', x: 621, y: 744, w: 26, h: 12, negro: true, texto: ['MASTER'] }],
    para: 'Manda a tus auriculares lo que está saliendo por los parlantes.', como: ['Tocalo para prenderlo y otra vez para apagarlo.'] },
  { id: 'cue-canal', nombre: 'Escuchar un canal', dice: 'CUE 1 y 2', partes: [{ t: 'rect', x: 608, y: 782, w: 14, h: 14, negro: true, texto: ['1'] }, { t: 'rect', x: 634, y: 782, w: 14, h: 14, negro: true, texto: ['2'] }],
    para: 'Manda ese canal a tus auriculares para prepararlo sin que lo escuche el público.', como: ['Tocá el número del canal que querés escuchar.', 'Tocalo de nuevo para sacarlo.'], shift: 'Tocándolo al ritmo, le marcás el tempo del tema a mano.' },
  { id: 'cross', nombre: 'Crossfader', dice: null, partes: [{ t: 'hfader', x: 621, y: 849, l: 84, w: 16, h: 36, pos: 0 }],
    para: 'Pasa de un deck al otro. En esta consola es el protagonista: con una mano movés el plato y con la otra cortás el sonido acá.',
    como: ['A la izquierda suena el deck 1 y a la derecha el 2.', 'En el medio suenan los dos.', 'Para el scratch, abrilo y cerralo cortito mientras movés el plato.'], shift: 'Al moverlo, el tema del otro lado arranca solo.' },
];

const efectos = [
  { id: 'palancas', nombre: 'Palancas de efecto', dice: 'LOCK ON / ON', partes: [{ t: 'palanca', x: 556, y: 521, w: 34, h: 38 }, { t: 'palanca', x: 686, y: 521, w: 34, h: 38 }],
    para: 'Prenden el efecto. Son grandes para poder pegarles rápido en medio de una rutina.',
    como: ['Hacia vos (ON): suena mientras la sostenés y se corta al soltarla.', 'Hacia el fondo (LOCK ON): queda prendido aunque la sueltes.', 'Volvé al medio para apagarlo.'] },
  { id: 'fx-nivel', nombre: 'Cantidad de efecto', dice: 'LEVEL/DEPTH', partes: [{ t: 'perilla', x: 621, y: 536, r: 14 }], para: 'Regula cuánto se nota el efecto.', como: ['Hacia MIN, casi nada. Hacia MAX, a pleno.'] },
  { id: 'fx-botones', nombre: 'Elegir efectos', dice: 'FX1 y FX2: 1, 2 y 3', partes: [531, 556, 580, 661, 686, 710].map((x, i) => ({ t: 'rect', x, y: 581, w: 15, h: 13, negro: true, texto: [String(i % 3 + 1)] })),
    para: 'Cada grupo tiene tres efectos listos. Los botones eligen cuáles usar.', como: ['Tocá 1, 2 o 3 para elegir el efecto de ese lugar en el panel FX del programa.', 'Después prendelo con la palanca.'],
    shift: 'El 1 cambia de efecto. El 2 y el 3 hacen más corto o más largo el tiempo con el que sigue al ritmo.' },
  { id: 'shift', nombre: 'Segunda función', dice: 'SHIFT', partes: [{ t: 'rect', x: 621, y: 581, w: 26, h: 13, claro: true }], para: 'Mientras lo tenés apretado, los demás botones hacen otra cosa.', como: ['Mantenelo apretado y tocá otro botón.', 'La segunda función suele estar escrita abajo, en un recuadro.'] },
];

// Atrás: el dibujo de la pág. 19 va de 119 a 1103 y está espejado.
const at = (u) => 1082 - (u - 119) / 984 * 923;
const atras = [
  { id: 'usb', nombre: 'USB de la compu', dice: 'USB', partes: [{ t: 'usbb', cara: 'atras', x: at(775) }], para: 'Conecta la consola con la compu, que es donde corre Serato.', como: ['Usá el cable que viene con la consola.', 'Enchufala directo: con un hub no funciona.', 'Si tu compu solo tiene USB-C, hace falta un adaptador.'] },
  { id: 'salida', nombre: 'Salida a parlantes', dice: 'MASTER', partes: [{ t: 'rca', cara: 'atras', x: at(827), color: '#c8322b' }, { t: 'rca', cara: 'atras', x: at(853), color: '#e9e9e4' }], para: 'De acá sale la música hacia los parlantes o el amplificador.', como: ['Usá un cable RCA: L es izquierda y R es derecha.', 'Conectá con los parlantes apagados.'] },
  { id: 'mic', nombre: 'Entrada de micrófono', dice: 'MIC', partes: [{ t: 'jack', cara: 'atras', x: at(918), r: 11 }], para: 'Para enchufar un micrófono con cable.', como: ['Entra una ficha grande de 6,3 mm (1/4").'] },
  { id: 'mic-nivel', nombre: 'Volumen del micrófono', dice: 'LEVEL', partes: [{ t: 'perillita', cara: 'atras', x: at(947) }], para: 'Sube o baja el micrófono. En esta consola está atrás.', como: ['Subilo de a poco mientras hablás.', 'Si no usás micrófono, dejalo en el mínimo.'] },
  { id: 'candado', nombre: 'Traba de seguridad', dice: null, partes: [{ t: 'ranura', cara: 'atras', x: at(991) }], para: 'Para atar la consola con un cable con candado.', como: ['Es para cables tipo Kensington, como los de las notebooks.'] },
];

export default {
  id: 'ddjrev1', nombre: 'DDJ-REV1', marca: 'Pioneer DJ',
  caja: { x: 159, y: 442, w: 923, h: 439 }, ancho: 1113, alto: .83,
  programa: 'Serato DJ Lite en la compu',
  zonas: [
    { id: 'todo', nombre: 'Todo', color: 'turquesa', vista: { x: 620, y: 664, w: 1000, h: 480 } },
    { id: 'd1', nombre: 'Deck 1', titulo: 'Deck 1 (izquierda)', color: 'magenta', vista: { x: 312, y: 662, w: 320, h: 445 }, partes: deck(1) },
    { id: 'mezcla', nombre: 'Mezclador', color: 'amarillo', vista: { x: 620, y: 662, w: 350, h: 445 }, partes: mezclador },
    { id: 'fx', nombre: 'Efectos', color: 'verde', vista: { x: 620, y: 545, w: 230, h: 130 }, partes: efectos },
    { id: 'd2', nombre: 'Deck 2', titulo: 'Deck 2 (derecha)', color: 'naranja', vista: { x: 928, y: 662, w: 320, h: 445 }, partes: deck(2) },
    { id: 'atras', nombre: 'Atrás', color: 'azul', vista: { cara: 'atras', x: at(880), w: 360 }, partes: atras },
    { id: 'adelante', nombre: 'Adelante', color: 'turquesa', vista: { cara: 'adelante', x: 400, w: 560 }, partes: [
      { id: 'auriculares', nombre: 'Auriculares', dice: null, partes: [{ t: 'jack', cara: 'adelante', x: 220, r: 8 }], para: 'Para enchufar tus auriculares.', como: ['Entra la ficha chica de 3,5 mm.', 'Tienen que ser de 32 ohms o más.'] }] },
  ],
  escritos: [
    ...[0, 612].flatMap((d) => [
      ['−', 262 + d, 499, 9], ['0', 315 + d, 498, 6], ['+', 367 + d, 499, 9],
      ['AUTO LOOP', 262 + d, 510], ['1/2X', 301 + d, 510], ['2X', 327 + d, 510], ['SYNC', 367 + d, 510],
      ['RELOOP', 262 + d, 533, 5, 'caja'], ['IN', 301 + d, 533, 5, 'caja'], ['OUT', 327 + d, 533, 5, 'caja'], ['OFF', 367 + d, 533, 5, 'caja'],
    ]),
    ['PHONES LEVEL', 199, 499, 5.5], ['MASTER LEVEL', 1042, 498, 5.5], ['DECK', 222, 516, 6], ['VINYL', 222, 526, 5, 'caja'], ['DECK', 1019, 516, 6], ['VINYL', 1019, 526, 5, 'caja'], ['TEMPO', 178, 518, 4.5], ['RANGE', 178, 524, 4.5], ['TEMPO', 1063, 518, 4.5], ['RANGE', 1063, 524, 4.5],
    ...[[438, 491], [803, 750]].flatMap(([a, b]) => [['TRIM', a, 451], ['FILTER', a, 499], ['HI', b, 451], ['MID', b, 499], ['LOW', b, 546], ['LPF', a - 18, 539, 5], ['HPF', a + 18, 539, 5]]),
    ['LOAD', 583, 474], ['LOAD', 659, 474], ['LOCK ON', 556, 495, 6], ['LOCK ON', 686, 495, 6], ['ON', 556, 551, 6], ['ON', 686, 551, 6], ['LEVEL/DEPTH', 621, 513, 6], ['MIN', 604, 553, 5], ['MAX', 638, 553, 5],
    ['FX1', 556, 568, 6], ['FX2', 686, 568, 6], ['SHIFT', 621, 568, 6, 'caja'], ['SELECT', 531, 593, 4.5, 'caja'], ['BEAT', 568, 593, 4.5, 'caja'], ['SELECT', 661, 593, 4.5, 'caja'], ['BEAT', 698, 593, 4.5, 'caja'],
    ...ocho.map((x, i) => [['BEAT JUMP', 'ROLL', 'TRANS', 'SCR. BANK'][i % 4], x, 627, 4.2, 'caja']),
    ['PHONES CUE', 621, 763, 5.5],
  ],
  lineas: [[467, 602, 773, 602, 1.2], [467, 602, 404, 541, 1.2], [773, 602, 836, 541, 1.2], [160, 541, 404, 541, 1.2], [836, 541, 1081, 541, 1.2], [490, 714, 490, 862, .8], [750, 714, 750, 862, .8]],
  escritosAtras: [['USB', at(775)], ['MASTER', at(840)], ['MIC', at(918)], ['LEVEL', at(947)]],
  escritosAdelante: [['PHONES', 220]],
};
