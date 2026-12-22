// Eingabe: Tastatur und Touch-Stick → Richtung (dx, dy in -1..1) und Aktion.
export function createInput(zone, knobBase, knob) {
  const keys = new Set();
  const st = { dx: 0, dy: 0, action: false };
  let touch = null;
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return; // Namensfeld
    if (['Space', 'Enter', 'KeyE'].includes(e.code) && !e.repeat) st.action = true;
    keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const R = 44;
  zone.addEventListener('pointerdown', (e) => {
    if (touch) return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    zone.setPointerCapture(e.pointerId);
    knobBase.hidden = false;
    knobBase.style.left = e.clientX + 'px'; knobBase.style.top = e.clientY + 'px';
    knob.style.transform = 'translate(0px,0px)';
  });
  zone.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    let dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    touch.dx = dx / R; touch.dy = dy / R;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const end = (e) => { if (touch && e.pointerId === touch.id) { touch = null; knobBase.hidden = true; } };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  return {
    st, keys,
    poll() {
      let dx = 0, dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      if (touch) { const m = Math.hypot(touch.dx, touch.dy); if (m > 0.2) { dx = touch.dx; dy = touch.dy; } }
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      st.dx = dx; st.dy = dy;
      return st;
    },
    take() { const a = st.action; st.action = false; return a; },
  };
}
