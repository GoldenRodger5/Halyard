import { build } from './loop.js';
window.start = async (scale, lips, font) => { const f = await build(document.querySelector('canvas'), scale, lips, font); window.film = f; return f.T; };
window.shot = (t, n, open, q = 0.93) => { film.S.shoot(t, film.pose, n, open); return document.querySelector('canvas').toDataURL('image/jpeg', q); };
