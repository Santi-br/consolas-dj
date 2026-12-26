// Consolas del inicio, en el orden en que se muestran. La ficha de cada una se carga recién al elegirla.
import flx4 from './fotos/flx4.webp';
import ddjrev1 from './fotos/ddjrev1.webp';
import cdj3000 from './fotos/cdj3000.webp';
import djma9 from './fotos/djma9.webp';
import xdjrx3 from './fotos/xdjrx3.webp';

export default [
  { id: 'flx4', nombre: 'DDJ-FLX4', que: 'Para empezar, con la compu o el celular', color: 'turquesa', ancho: 1.25, foto: flx4, cargar: () => import('./consolas/flx4.js') },
  { id: 'ddjrev1', nombre: 'DDJ-REV1', que: 'Para aprender scratch, con la compu', color: 'magenta', ancho: 1.3, foto: ddjrev1, cargar: () => import('./consolas/ddjrev1.js') },
  //RX3 { id: 'xdjrx3', nombre: 'XDJ-RX3', que: 'Todo en uno, funciona sin compu', color: 'amarillo', ancho: 1.6, foto: xdjrx3, cargar: () => import('./consolas/xdjrx3.js') },
  { id: 'cdj3000', nombre: 'CDJ-3000', que: 'El reproductor de los boliches', color: 'naranja', ancho: .86, foto: cdj3000, cargar: () => import('./consolas/cdj3000.js') },
  { id: 'djma9', nombre: 'DJM-A9', que: 'El mezclador de los boliches', color: 'verde', ancho: 1.02, foto: djma9, cargar: () => import('./consolas/djma9.js') },
];
