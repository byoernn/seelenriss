// Zwischenbilder: Die Simulation rechnet 30 Schritte pro Sekunde, der Bildschirm zeigt 60 oder mehr Bilder.
// Vor jedem Schritt merkt sich das Spiel die Orte. Beim Zeichnen stehen alle Figuren anteilig dazwischen.
// Die Simulation merkt davon nichts: Nach dem Zeichnen gelten wieder die echten Orte.

const alt = new WeakMap();
const alle = (run) => [run.p, ...run.mobs, ...run.shots, ...(run.begleiter ? [run.begleiter] : [])];

/** Vor jedem Schritt aufrufen. */
export function merken(run) { for (const o of alle(run)) { const v = alt.get(o); if (v) { v.x = o.x; v.y = o.y; } else alt.set(o, { x: o.x, y: o.y }); } }

/** Zeichnet mit Orten zwischen dem letzten und dem aktuellen Schritt. a: 0 bis 1. Sprünge über 24 Pixel bleiben hart. */
export function dazwischen(run, a, zeichnen) {
  const echt = [];
  for (const o of alle(run)) {
    const v = alt.get(o);
    if (!v || Math.abs(o.x - v.x) > 24 || Math.abs(o.y - v.y) > 24) continue;
    echt.push([o, o.x, o.y]); o.x = v.x + (o.x - v.x) * a; o.y = v.y + (o.y - v.y) * a;
  }
  try { zeichnen(); } finally { for (const [o, x, y] of echt) { o.x = x; o.y = y; } }
}
