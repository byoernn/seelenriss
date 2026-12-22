// Zeichnet die App-Symbole mit Chromium (Playwright) nach public/icons/.
// Aufruf: node tools/icons.cjs. Nur nötig, wenn sich das Motiv ändert. Die PNG-Dateien liegen im Repo.
const { chromium } = require('playwright');
const fs = require('fs');

const draw = `(size, pad) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const s = size / 512;
  g.fillStyle = '#0b0812'; g.fillRect(0, 0, size, size);
  const r = g.createRadialGradient(256 * s, 270 * s, 10 * s, 256 * s, 270 * s, 250 * s);
  r.addColorStop(0, 'rgba(168,121,255,0.55)'); r.addColorStop(1, 'rgba(11,8,18,0)');
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  g.save(); g.translate(256 * s, 256 * s); g.scale(s * (1 - pad), s * (1 - pad)); g.translate(-256, -256);
  // Kristall
  g.fillStyle = '#5ff0d8';
  g.beginPath(); g.moveTo(256, 70); g.lineTo(350, 230); g.lineTo(256, 440); g.lineTo(162, 230); g.closePath(); g.fill();
  g.fillStyle = '#c8fff4';
  g.beginPath(); g.moveTo(256, 70); g.lineTo(290, 230); g.lineTo(256, 440); g.lineTo(222, 230); g.closePath(); g.fill();
  // Riss durch den Kristall
  g.strokeStyle = '#0b0812'; g.lineWidth = 16; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(250, 80); g.lineTo(276, 170); g.lineTo(236, 240); g.lineTo(280, 320); g.lineTo(254, 430); g.stroke();
  g.strokeStyle = '#a879ff'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(250, 80); g.lineTo(276, 170); g.lineTo(236, 240); g.lineTo(280, 320); g.lineTo(254, 430); g.stroke();
  g.restore();
  return c.toDataURL('image/png');
}`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  fs.mkdirSync('public/icons', { recursive: true });
  for (const [name, size, pad] of [['icon-192.png', 192, 0.08], ['icon-512.png', 512, 0.08], ['maskable-512.png', 512, 0.3]]) {
    const url = await p.evaluate(`(${draw})(${size}, ${pad})`);
    fs.writeFileSync('public/icons/' + name, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
  console.log('public/icons/ geschrieben');
})();
