/* global type */
/** Original prompt/reveal composition, reflowed into each platform's safe box. */
window.COUNT = 2;
window.slide = (i, g, s) => {
  const d = window.POST.content;
  const k = window.POST.kit;
  const { x0: x, y0: y, x1, y1 } = s.box;
  const w = x1 - x, h = y1 - y;
  const ink = k?.ink ?? '#172b27', paper = k?.paper ?? '#f3eee3';
  const dark = d.material === 'tiles';
  const bg = dark ? ink : paper, fg = dark ? paper : ink;
  g.fillStyle = bg; g.fillRect(0, 0, s.W, s.H);
  const world = window.PICS.world;
  if (world) {
    const imageHeight = s.W * world.height / world.width;
    g.drawImage(world, 0, s.H - imageHeight, s.W, imageHeight);
    // A quiet product rail leaves the useful answer unobstructed.
    g.fillStyle = bg; g.fillRect(x - 12, y1 - 190, w + 24, 190);
  }
  // Each material has its own object and composition, rather than a brand-colour swap.
  if (d.material === 'receipt') {
    g.fillStyle = ink; g.fillRect(0, 0, 24, s.H);
    g.strokeStyle = ink; g.lineWidth = 3; g.setLineDash([6, 12]);
    g.beginPath(); g.moveTo(x, y + h - 216); g.lineTo(x1, y + h - 216); g.stroke(); g.setLineDash([]);
  } else if (d.material === 'paper') {
    g.strokeStyle = '#b9ad9a'; g.lineWidth = 2;
    for (let row = y + 264; row < y1 - 220; row += 76) { g.beginPath(); g.moveTo(x, row); g.lineTo(x1, row); g.stroke(); }
  } else {
    g.fillStyle = '#243b35';
    for (let col = 0; col < 7; col++) g.fillRect(x + col * w / 7, y + 222, w / 7 - 8, 9);
  }
  const text = (words, xx, yy, ww, hh, size, opts = {}) => type(g, words, { x: xx, y: yy, w: ww, h: hh, size, min: 34, font: window.POST.name ? 'KitText' : 'Arial', color: fg, ...opts });
  text(`${d.series}  ${i + 1}/2`, x, y, w, 66, 36, { weight: 600 });
  text(i ? d.reveal : d.hook, x, y + 92, w, 170, 76, { font: window.POST.name ? 'KitDisplay' : 'Georgia', weight: 600 });
  const lines = i ? d.visual.answer : d.visual.prompt;
  const top = y + 340, span = h - 640, row = Math.min(130, span / lines.length);
  lines.forEach((line, n) => {
    const yy = top + row * n;
    if (dark) {
      g.fillStyle = paper; g.fillRect(x + 8, yy - 8, w - 16, row - 12);
      text(line, x + 34, yy + 8, w - 68, row - 40, 68, { color: ink, weight: 700, align: 'center' });
    } else text(line, x + 18, yy, w - 36, row - 16, 72, { font: d.material === 'paper' ? (window.POST.fonts.RedPen ? 'RedPen' : 'KitAccent') : 'KitText', weight: 600, color: d.material === 'paper' && i ? (k?.mark ?? ink) : fg });
  });
  if (i) {
    text(d.useful, x, y1 - 310, w, 86, 42);
    text(d.connection.label, x, y1 - 164, w, 62, 40, { weight: 700 });
    text(d.connection.action, x, y1 - 96, w, 86, 36);
  } else text('Swipe for the answer →', x, y1 - 110, w, 72, 40);
};
