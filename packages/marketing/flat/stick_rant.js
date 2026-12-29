/** Starter for the rant: a laundromat at night. One is furious about small talk. The other has socks. */
/* global G, W, H, L, clamp, ease, voice, Stick, topic, oneWord, poseAt, eyesShut */
window.END = window.TIMING.end;
const drawWasher = (g, x, y, t) => { g.fillStyle = '#e9eef0'; g.strokeStyle = '#14110f'; g.lineWidth = 7; g.beginPath(); g.roundRect(x, y, 300, 390, 22); g.fill(); g.stroke(); g.fillStyle = '#9fb7c4'; g.fillRect(x + 26, y + 26, 248, 44); g.beginPath(); g.arc(x + 150, y + 220, 108, 0, 7); g.fillStyle = '#c7d4da'; g.fill(); g.stroke(); g.save(); g.beginPath(); g.arc(x + 150, y + 220, 82, 0, 7); g.fillStyle = '#2f5c7d'; g.fill(); g.clip(); g.translate(x + 150, y + 220); g.rotate(t * 2.4); for (const [a, c] of [[0, '#e2574c'], [2.1, '#f2c14e'], [4.2, '#f4ead9']]) { g.fillStyle = c; g.beginPath(); g.ellipse(Math.cos(a) * 44, Math.sin(a) * 44, 40, 24, a, 0, 7); g.fill(); } g.restore(); };
function room(g, t, sign) {
  const w = g.createLinearGradient(0, 0, 0, 1300); w.addColorStop(0, '#17505a'); w.addColorStop(1, '#2f8184'); g.fillStyle = w; g.fillRect(-600, -200, 2400, 1700); g.fillStyle = '#123f48'; g.fillRect(-600, 1330, 2400, 900);
  g.fillStyle = 'rgba(255,240,190,.16)'; for (const x of [150, 760]) { g.beginPath(); g.moveTo(x - 60, 130); g.lineTo(x + 180, 130); g.lineTo(x + 420, 1330); g.lineTo(x - 300, 1330); g.fill(); } g.fillStyle = '#fff3c9'; for (const x of [150, 760]) g.fillRect(x - 60, 112, 240, 22);
  if (sign) { g.save(); g.translate(540, 560); g.fillStyle = '#ff7f6e'; g.font = '74px Lilita'; g.textAlign = 'center'; g.shadowColor = '#ff7f6e'; g.shadowBlur = 34; g.fillText('OPEN 24 HRS', 0, 0); g.restore(); }
  for (const x of [-250, 70, 390, 710, 1030]) drawWasher(g, x, 700, t + x);
  g.fillStyle = '#d98b45'; g.strokeStyle = '#14110f'; g.lineWidth = 8; g.beginPath(); g.roundRect(-80, 1420, 1240, 46, 12); g.fill(); g.stroke(); for (const x of [40, 520, 1000]) { g.fillStyle = '#a8642c'; g.fillRect(x, 1466, 34, 150); }
}
const bun = (g, u, f, s) => { g.fillStyle = '#c2513f'; g.beginPath(); g.arc(-f * 0.3, -0.98 * u, 0.25 * u, 0, 7); g.fill(); s(); g.beginPath(); g.ellipse(0, 0, 0.74 * u, 0.88 * u, 0, Math.PI * 1.06, Math.PI * 1.94); g.quadraticCurveTo(f, -0.52 * u, -0.70 * u, -0.27 * u); g.fill(); s(); }, beard = (g, u, f, s) => { g.lineWidth = 6; for (const k of [-0.2, 0, 0.2]) { g.beginPath(); g.moveTo(k * u, -0.86 * u); g.lineTo(k * 1.6 * u, -1.08 * u); s(undefined, 6); } };
const acting = [[0, { turn: -0.6, lid: 0.35, brow: 0, l: [-0.35, 0.95], r: [0.30, 0.95], lean: 0 }], [1.1, { l: [-0.85, 0.35], lid: 0.1, brow: 0.8, lean: -0.1 }], [2.4, { l: [-0.95, 0.1], r: [0.95, 0.1], lid: 0, brow: 1, turn: -0.1 }], [3.7, { turn: -0.7, lid: 0.45, l: [-0.45, 0.8], lean: -0.18 }], [5.2, { turn: 0.7, lid: 1, r: [0.4, 0.7] }], [6.4, { turn: -0.5, lid: 0.4 }]];
window.draw = (t) => {
  const g = G, close = t > 2.4 && t < 5.2, only = t >= 5.2 && t < 6.4; g.save(); if (close) { g.translate(540, 900); g.scale(1.3, 1.3); g.translate(-770, -960); } else if (only) { g.translate(540, 900); g.scale(1.3, 1.3); g.translate(-330, -960); }
  room(g, t, !close && !only); Stick(300, 1410, 2.0, { hat: beard, fill: '#f0d9c4' }, { turn: 0.55, eyes: [0.6, 0], lid: eyesShut(t, 0.4) ? 1 : 0.22, l: [-0.3, 0.98], r: [0.34, 0.92] }); Stick(770, 1410, 2.0, { hat: bun, fill: '#fbeee0' }, { ...poseAt(t, acting), open: voice(t, 'mad'), nod: Math.sin(t * 6) * 0.12 * voice(t, 'mad'), mood: -0.6 });
  g.restore(); topic(['Asking "how are you"', 'and not waiting for the answer']); oneWord(t);
};
