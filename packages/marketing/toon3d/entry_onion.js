import { build } from './onion.js';
window.start = async (scale) => { const f = await build(document.querySelector('canvas'), scale); window.film = f; return f.T; };
window.shot = (t, n, open, q = 0.93) => { film.S.shoot(t, film.sceneAt(t), film.fast(t) ? n * 2 : n, open); return document.querySelector('canvas').toDataURL('image/jpeg', q); };
