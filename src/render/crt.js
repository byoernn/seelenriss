// Ausgabe mit Röhren-Effekt (WebGL2): weiche Kanten waagerecht wie beim Composite-Signal,
// Leuchten nach Helligkeit, leichter Farbsaum, gewölbtes Bild. Keine Zeilen, keine Maske.
// Ohne WebGL2: Canvas 2D mit einfacher Glättung.

export const LEVELS = {
  aus: { soft: 0, vsharp: 1, bloom: 0, chroma: 0, curve: 0, vignette: 0 },
  leicht: { soft: 0.55, vsharp: 0.3, bloom: 0.35, chroma: 0.18, curve: 0.035, vignette: 0.25 },
  stark: { soft: 0.9, vsharp: 0.22, bloom: 0.6, chroma: 0.32, curve: 0.07, vignette: 0.4 },
};

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

// Helle Anteile für das Leuchten, verkleinert
const FS_BRIGHT = `#version 300 es
precision mediump float;
uniform sampler2D src; in vec2 uv; out vec4 o;
void main(){
  vec3 c = texture(src, vec2(uv.x, 1.0 - uv.y)).rgb;
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  o = vec4(c * smoothstep(0.45, 0.95, l), 1.0);
}`;

const FS_BLUR = `#version 300 es
precision mediump float;
uniform sampler2D src; uniform vec2 dir; in vec2 uv; out vec4 o;
void main(){
  vec3 s = texture(src, uv).rgb * 0.227;
  s += (texture(src, uv + dir * 1.385).rgb + texture(src, uv - dir * 1.385).rgb) * 0.316;
  s += (texture(src, uv + dir * 3.23).rgb + texture(src, uv - dir * 3.23).rgb) * 0.070;
  o = vec4(s, 1.0);
}`;

const FS_CRT = `#version 300 es
precision highp float;
uniform sampler2D src; uniform sampler2D glow;
uniform vec2 size; uniform float scale, soft, vsharp, bloom, chroma, curve, vignette;
in vec2 uv; out vec4 o;
vec3 tap(vec2 t){
  // y fast scharf, x weich (lineare Filterung + Abstand)
  float ty = floor(t.y - 0.5) + 0.5, fy = t.y - ty;
  fy = clamp((fy - 0.5) * scale * vsharp + 0.5, 0.0, 1.0);
  float x = t.x;
  if (soft == 0.0) { float tx = floor(t.x - 0.5) + 0.5, fx = t.x - tx; x = tx + clamp((fx - 0.5) * scale + 0.5, 0.0, 1.0); }
  return texture(src, vec2(x, ty + fy) / size).rgb;
}
vec3 row(vec2 t){
  if (soft == 0.0) return tap(t);
  vec3 c = tap(t) * 0.4;
  c += (tap(t + vec2(0.5 * soft, 0.0)) + tap(t - vec2(0.5 * soft, 0.0))) * 0.2;
  c += (tap(t + vec2(soft, 0.0)) + tap(t - vec2(soft, 0.0))) * 0.1;
  return c;
}
void main(){
  vec2 q = uv * 2.0 - 1.0;
  q *= 1.0 + curve * dot(q, q) * vec2(0.6, 1.0) - curve * 0.5;
  vec2 u = q * 0.5 + 0.5;
  if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 t = vec2(u.x, 1.0 - u.y) * size;
  vec3 c = row(t);
  if (chroma > 0.0) { c.r = row(t + vec2(chroma, 0.0)).r; c.b = row(t - vec2(chroma, 0.0)).b; }
  c += texture(glow, vec2(u.x, u.y)).rgb * bloom;
  // abgerundete, dunkle Ränder
  vec2 e = min(u, 1.0 - u) * vec2(size.x / size.y, 1.0);
  float edge = smoothstep(0.0, 0.025 + curve * 0.3, min(e.x, e.y));
  float vig = 1.0 - vignette * dot(q * 0.7, q * 0.7);
  o = vec4(c * edge * vig, 1.0);
}`;

export function createOutput(view) {
  const gl = view.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return fallback(view);
  const prog = (fs) => {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  let P;
  try { P = { bright: prog(FS_BRIGHT), blur: prog(FS_BLUR), crt: prog(FS_CRT) }; } catch (e) { console.warn(e); return fallback(view); }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };
  const src = tex();
  let gw = 0, gh = 0, g1, g2, f1, f2;
  const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  return {
    kind: 'webgl2',
    draw(low, level) {
      const L = LEVELS[level] || LEVELS.leicht, W = low.width, H = low.height;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, low);
      if (L.bloom > 0) {
        const w = Math.ceil(W / 4), h = Math.ceil(H / 4);
        if (w !== gw || h !== gh) { gw = w; gh = h; g1 = tex(w, h); g2 = tex(w, h); f1 = fbo(g1); f2 = fbo(g2); }
        gl.viewport(0, 0, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f1); gl.useProgram(P.bright.p); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(P.bright.u.src, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.src, 0);
        for (let k = 0; k < 2; k++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.bindTexture(gl.TEXTURE_2D, g1); gl.uniform2f(P.blur.u.dir, 1 / w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.bindFramebuffer(gl.FRAMEBUFFER, f1); gl.bindTexture(gl.TEXTURE_2D, g2); gl.uniform2f(P.blur.u.dir, 0, 1 / h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, view.width, view.height);
      gl.useProgram(P.crt.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L.bloom > 0 ? g1 : src);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src);
      const u = P.crt.u;
      gl.uniform1i(u.src, 0); gl.uniform1i(u.glow, 1);
      gl.uniform2f(u.size, W, H); gl.uniform1f(u.scale, view.height / H);
      gl.uniform1f(u.soft, L.soft); gl.uniform1f(u.vsharp, L.vsharp); gl.uniform1f(u.bloom, L.bloom);
      gl.uniform1f(u.chroma, L.chroma); gl.uniform1f(u.curve, L.curve); gl.uniform1f(u.vignette, L.vignette);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

function fallback(view) {
  const x = view.getContext('2d');
  return {
    kind: 'canvas2d',
    draw(low, level) {
      x.imageSmoothingEnabled = level !== 'aus';
      x.drawImage(low, 0, 0, view.width, view.height);
    },
  };
}
