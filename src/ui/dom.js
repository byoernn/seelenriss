// Kleine Helfer für DOM ohne innerHTML. Die CSP erlaubt keine Inline-Stile im HTML.

/**
 * Element bauen. attrs: class, text, onclick, disabled, hidden, style-Variablen als { '--c': … }.
 * Kinder: Elemente, Texte oder Listen davon. null wird übersprungen.
 */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  const add = (c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c instanceof Node ? c : String(c));
  };
  kids.forEach(add);
  return el;
}

export const btn = (text, onclick, cls = 'btn', disabled = false) => h('button', { class: cls, text, onclick, disabled });
