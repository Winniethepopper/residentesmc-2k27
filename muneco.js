// El personaje del vestidor: la skin en 3D (WebGL, sin librerías) y las partículas del juego por encima (canvas 2D).

/** Skin propia para quien no tiene ninguna: un residente con capote ámbar. */
export function skinDeCasa() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  let s = 7; const azar = () => (s = s * 16807 % 2147483647) / 2147483647;
  const pinta = (x, y, w, h, [r, v, a], ruido = 14) => { for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) { const n = (azar() - .5) * ruido; g.fillStyle = `rgb(${r + n | 0},${v + n | 0},${a + n | 0})`; g.fillRect(i, j, 1, 1); } };
  const piel = [214, 160, 122], pelo = [58, 38, 30], tela = [150, 94, 28], cuero = [52, 40, 46], bota = [30, 25, 30], oro = [240, 200, 80];
  pinta(0, 0, 32, 16, piel, 8); pinta(8, 0, 8, 8, pelo); pinta(0, 8, 32, 3, pelo); pinta(0, 8, 7, 6, pelo); pinta(17, 8, 15, 7, pelo); pinta(8, 11, 1, 1, pelo); pinta(15, 11, 1, 1, pelo);
  for (const [x, col] of [[9, '#fff'], [10, '#2f7f78'], [13, '#2f7f78'], [14, '#fff']]) { g.fillStyle = col; g.fillRect(x, 12, 1, 1); } g.fillStyle = '#a56a50'; g.fillRect(11, 14, 2, 1);
  pinta(16, 16, 24, 16, tela); pinta(20, 20, 8, 1, oro, 6); pinta(23, 20, 2, 9, cuero, 8); pinta(16, 29, 24, 1, cuero, 8); pinta(23, 29, 2, 1, oro, 4);
  for (const [x, y] of [[40, 16], [32, 48]]) { pinta(x, y, 16, 16, tela); pinta(x, y + 11, 16, 1, oro, 6); pinta(x, y + 12, 16, 4, piel, 8); pinta(x + 8, y, 4, 4, piel, 8); }
  for (const [x, y] of [[0, 16], [16, 48]]) { pinta(x, y, 16, 16, cuero, 10); pinta(x, y + 12, 16, 4, bota, 8); pinta(x + 8, y, 4, 4, bota, 8); }
  return c;
}

/** Las skins antiguas miden 64 × 32 y no traen brazo ni pierna izquierdos: se copian de los derechos. */
async function lienzo(url) {
  const i = new Image(); i.src = url; await i.decode(); if (i.width !== 64 || i.height !== 64 && i.height !== 32) throw new Error('skin rara');
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
  if (i.height === 32) { g.drawImage(i, 0, 16, 16, 16, 16, 48, 16, 16); g.drawImage(i, 40, 16, 16, 16, 32, 48, 16, 16); }
  return c;
}

const VERT = 'attribute vec3 p;attribute vec2 t;attribute vec3 n;uniform mat4 m,v;varying vec2 u;varying float l;void main(){vec3 q=normalize((m*vec4(n,0.)).xyz);l=.56+.44*max(0.,dot(q,normalize(vec3(-.35,.75,.65))));u=t/64.;gl_Position=v*m*vec4(p,1.);}';
const FRAG = 'precision mediump float;uniform sampler2D s;varying vec2 u;varying float l;void main(){vec4 c=texture2D(s,u);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*l,1.);}';

/** Caja de la skin: u,v es la esquina de su hueco en la textura; f, lo que se infla la capa de fuera. */
function caja(u, v, w, h, d, y0, f) {
  const x = w / 2 + f, z = d / 2 + f, a = y0 + h + f, b = y0 - f, o = [];
  const cara = (e, [tu, tv, tw, th], n) => { const uv = [[tu, tv], [tu + tw, tv], [tu + tw, tv + th], [tu, tv + th]]; for (const i of [0, 3, 2, 0, 2, 1]) o.push(...e[i], ...uv[i], ...n); };
  cara([[-x, a, z], [x, a, z], [x, b, z], [-x, b, z]], [u + d, v + d, w, h], [0, 0, 1]);
  cara([[x, a, -z], [-x, a, -z], [-x, b, -z], [x, b, -z]], [u + 2 * d + w, v + d, w, h], [0, 0, -1]);
  cara([[-x, a, -z], [-x, a, z], [-x, b, z], [-x, b, -z]], [u, v + d, d, h], [-1, 0, 0]);
  cara([[x, a, z], [x, a, -z], [x, b, -z], [x, b, z]], [u + d + w, v + d, d, h], [1, 0, 0]);
  cara([[-x, a, -z], [x, a, -z], [x, a, z], [-x, a, z]], [u + d, v, w, d], [0, 1, 0]);
  cara([[-x, b, -z], [x, b, -z], [x, b, z], [-x, b, z]], [u + d + w, v, w, d], [0, -1, 0]);
  return o;
}

// --- Partículas: dibujos de 8 × 8 hechos a mano. a, b y c son los tres tonos de cada una.
const D = {
  llama: ['...a....', '..aa.a..', '..aaaa..', '.aabbaa.', '.abbbba.', '.abccba.', '..bccb..', '...bb...'],
  petalo: ['........', '..aa....', '.abba...', '.abbba..', '..abbba.', '...abba.', '....aa..', '........'],
  corazon: ['.aa..aa.', 'abbaabba', 'abbbbbba', 'abbbbbba', '.abbbba.', '..abba..', '...aa...', '........'],
  chispa: ['........', '...a....', '...b....', '.abcba..', '...b....', '...a....', '........', '........'],
  copo: ['...a....', '.a.a.a..', '..aba...', 'aabbbaa.', '..aba...', '.a.a.a..', '...a....', '........'],
  nota: ['...aaaa.', '...aaaa.', '...a..a.', '...a..a.', '.aaa.aaa', '.aaa.aaa', '.aa..aa.', '........'],
  humo: ['..aaa...', '.aabaaa.', 'aabbbaaa', 'abbbbbaa', 'aabbbbaa', '.aabbaa.', '..aaaa..', '........'],
  alma: ['..aaa...', '.abbba..', '.acbca..', '.abbbaa.', '..abbba.', '..aabba.', '....aa..', '.....a..'],
  gota: ['...a....', '...a....', '..aba...', '..aba...', '.abbba..', '.abcba..', '..aaa...', '........'],
  burbuja: ['..aaaa..', '.a....a.', 'a.cc...a', 'a.c....a', 'a......a', 'a......a', '.a....a.', '..aaaa..'],
  rayo: ['....ab..', '...ab...', '..ab....', '.abbbb..', '...ab...', '..ab....', '.ab.....', '........'],
  punto: ['........', '........', '...aa...', '..abba..', '..abba..', '...aa...', '........', '........'],
  signo: ['.aaaa...', '.a......', '.aaa....', '.a.a.aa.', '...a..a.', '..aa.aa.', '.....a..', '........'],
};
const QUE = { // dibujo, tonos, subida, vaivén, tamaño
  FLAME: ['llama', '#ff7a1c #ffc23d #fff3b0', 26, 4, 3], SOUL_FIRE_FLAME: ['llama', '#1fa7b8 #5fe6ec #e4ffff', 26, 4, 3], SOUL: ['alma', '#4a8f94 #9fe3e0 #1c4447', 22, 10, 3], SCULK_SOUL: ['alma', '#1d8f96 #4fe0dc #062c33', 30, 14, 3.4],
  CHERRY_LEAVES: ['petalo', '#e58ab8 #ffc4e0', -20, 22, 2.6], HEART: ['corazon', '#a0141c #ff4048', 24, 6, 3], DAMAGE_INDICATOR: ['corazon', '#4a080c #a5161e', 12, 20, 2.6], ENCHANT: ['signo', '#d9d2f2', 18, 12, 2.6], HAPPY_VILLAGER: ['chispa', '#2fae4a #58e070 #d6ffd9', 14, 10, 3.4],
  NOTE: ['nota', '#6bd84f', 26, 10, 3], SNOWFLAKE: ['copo', '#cfe9ff #ffffff', -16, 12, 2.6], END_ROD: ['chispa', '#d8cfe8 #ffffff #ffffff', 18, 8, 3.2], REVERSE_PORTAL: ['chispa', '#7a28c8 #b45cff #f0d0ff', 34, 14, 3], FIREWORK: ['chispa', '#ffd24a #fff3c0 #ffffff', 20, 40, 3.2],
  COPPER_FIRE_FLAME: ['llama', '#2f9e6b #6fe3a1 #eafff0', 26, 4, 3], ELECTRIC_SPARK: ['rayo', '#7fd4ff #f4fdff', 10, 34, 2.8], FIREFLY: ['punto', '#b7e04a #fbffb0', 12, 26, 3.2], PORTAL: ['punto', '#5b1fa8 #b56bff', -22, 18, 3],
  DOLPHIN: ['gota', '#3f8fd6 #9ed8ff #ffffff', 8, 22, 2.8], DRIPPING_HONEY: ['gota', '#d98a12 #ffc24a #fff0b8', -30, 2, 2.8], CRIMSON_SPORE: ['punto', '#8f2230 #e0525e', -8, 24, 2.6], GLOW: ['chispa', '#2fb9a5 #8ffbe6 #ffffff', 14, 14, 3.2],
  SQUID_INK: ['humo', '#0d0c12 #2b2838', 16, 26, 3.8], WHITE_ASH: ['punto', '#a9a5a2 #e8e5e2', -14, 20, 2.4], BUBBLE_POP: ['burbuja', '#8fd0ff #8fd0ff #ffffff', 24, 16, 3], LAVA: ['punto', '#d9400f #ffb03a', 30, 34, 3.6],
  WAX_ON: ['chispa', '#f0a030 #ffd27a #fff6d8', 12, 16, 3], WAX_OFF: ['chispa', '#cfd8e6 #ffffff #ffffff', 12, 16, 3], SMALL_FLAME: ['llama', '#ff8a2c #ffd05a #fff6cf', 20, 5, 2.2], WHITE_SMOKE: ['humo', '#cfcbc8 #f4f2f0', 26, 10, 3.2], ENCHANTED_HIT: ['chispa', '#2fa8c9 #8ff0ff #ffffff', 10, 28, 3],
  TRIAL_SPAWNER_DETECTION: ['llama', '#ff9a2c #ffd76a #fff6cf', 30, 10, 2.8], TRIAL_SPAWNER_DETECTION_OMINOUS: ['llama', '#1f9fd6 #7fe0ff #eaffff', 30, 10, 2.8], DUST_PLUME: ['humo', '#8d8378 #c9bfb2', 20, 24, 3.4], WITCH: ['signo', '#c24bff', 18, 20, 2.8], PALE_OAK_LEAVES: ['petalo', '#9aa39a #d5dcd2', -18, 24, 2.8],
  TRIAL_OMEN: ['signo', '#4fd0e8', 20, 16, 3], RAID_OMEN: ['signo', '#e05a6a', 20, 16, 3], OMINOUS_SPAWNING: ['punto', '#2c7fd6 #9fe0ff', 22, 24, 3.2], COMPOSTER: ['chispa', '#4a9a2c #8fe05a #e6ffd0', 14, 12, 3], WARPED_SPORE: ['punto', '#1f8f86 #5fe6d6', -8, 24, 2.6], NAUTILUS: ['burbuja', '#d99a5a #f2c98f #fff0d8', 16, 26, 2.8],
  GLOW_SQUID_INK: ['humo', '#1f9f92 #7ff5e2', 16, 26, 3.6], CRIT: ['chispa', '#c99a5a #ffe6b0 #ffffff', 10, 34, 3], ANGRY_VILLAGER: ['rayo', '#7a3030 #c96060', 22, 10, 3],
  CLOUD: ['humo', '#dcdcdc #ffffff', 12, 22, 3.6], LARGE_SMOKE: ['humo', '#2a272b #4d484f', 30, 12, 3.8], TOTEM_OF_UNDYING: ['chispa', '#5fd34a #f2e25a #fffbd0', 40, 34, 3.4],
};
// Mascotas: la cara de cada una, 8 × 8.
const CARAS = {
  BEE: ['.k....k.', '..k..k..', 'yyyyyyyy', 'yyyyyyyy', 'ykwyywky', 'ykwyywky', 'yyyyyyyy', 'kkkkkkkk', { y: '#f0b93a', k: '#3a2418', w: '#bfe9ff' }], CAT: ['o......o', 'oo....oo', 'oooooooo', 'ogkoogko', 'oooooooo', 'oowppwoo', 'ocwwwwco', '.oooooo.', { o: '#d9863b', g: '#8fe06a', k: '#1c1410', w: '#fff3e0', p: '#f29ba0', c: '#b5652a' }],
  ALLAY: ['..bbbb..', '.bbbbbb.', 'bbbbbbbb', 'bkbbbbkb', 'bkbbbbkb', 'bbbbbbbb', '.bbccbb.', '..cccc..', { b: '#58d6ff', k: '#0c3d5e', c: '#2fa4d8' }], FOX: ['o......o', 'ok....ko', 'oooooooo', 'oooooooo', 'wkooookw', 'wwwoowww', 'wwwkkwww', '.wwwwww.', { o: '#e07a2c', k: '#24160f', w: '#f7efe6' }],
  WOLF: ['g......g', 'gg....gg', 'gggggggg', 'gwkggkwg', 'gggggggg', 'ggdkkdgg', 'ggddddgg', '.grrrrg.', { g: '#d8d2cc', k: '#231d1b', w: '#ffffff', d: '#b5aaa2', r: '#c93c3c' }], PARROT: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'rwkrrkwr', 'rwwddwwr', 'rrrddrrr', 'rrrddrrr', '.byyyyb.', { r: '#d92b2b', w: '#ffffff', k: '#141014', d: '#4a4048', b: '#2f6fd6', y: '#f2c230' }],
  PANDA: ['kk....kk', 'kwwwwwwk', 'wwwwwwww', 'wkkwwkkw', 'wkwwwwkw', 'wwwkkwww', 'wwwwwwww', '.wwwwww.', { k: '#26222a', w: '#f2efe9' }], IRON_GOLEM: ['.iiiiii.', '.iiiiii.', '.kkkkkk.', '.rkiikr.', '.iinnii.', '.iinnii.', '.ignnii.', '.gginii.', { i: '#d6cdc2', k: '#5b5148', r: '#c43a2e', n: '#b8a897', g: '#5f9a48' }],
  BLAZE: ['yyyooyyy', 'yoyyyyoy', 'oyyyyyyo', 'ykkyykky', 'ykryyrky', 'yyyooyyy', 'yoddddoy', 'oyyyyyyo', { y: '#f7c843', o: '#e08a1f', k: '#3b1c08', r: '#ff5a2a', d: '#8a4310' }], WITHER_SKELETON: ['gggggggg', 'gggdgggg', 'gggggggg', 'gkkggkkg', 'gkkggkkg', 'gggkkggg', 'gkgkgkgg', 'gggggggg', { g: '#3f3d44', d: '#54515b', k: '#0d0c10' }],
  HAPPY_GHAST: ['wwwwwwww', 'wwwwwwww', 'wwwwwwww', 'wkkwwkkw', 'wwwwwwww', 'wpkwwkpw', 'wwwkkwww', 'l.l..l.l', { w: '#f6f1ec', k: '#5a5460', p: '#f2a3a8', l: '#cfc7cc' }], VEX: ['.bbbbbb.', 'bbbbbbbb', 'bbbbbbbb', 'bkrbbrkb', 'bbbbbbbb', 'bbkkkkbb', '.bbbbbb.', '..cbbc..', { b: '#9fb8cf', k: '#2a3a4c', r: '#ff5a6a', c: '#6f8aa6' }],
};
const caras = new Map();
function cara(valor) {
  if (caras.has(valor)) return caras.get(valor);
  const f = CARAS[valor] ?? CARAS.ALLAY, c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
  f.slice(0, 8).forEach((l, y) => [...l].forEach((p, x) => { if (p !== '.') { g.fillStyle = f[8][p]; g.fillRect(x, y, 1, 1); } }));
  caras.set(valor, c); return c;
}
const sellos = new Map();
function sello(valor) {
  if (sellos.has(valor)) return sellos.get(valor);
  const q = QUE[valor] ?? QUE.END_ROD, tonos = q[1].split(' '), c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
  D[q[0]].forEach((f, y) => [...f].forEach((l, x) => { if (l !== '.') { g.fillStyle = tonos['abc'.indexOf(l)] ?? tonos.at(-1); g.fillRect(x, y, 1, 1); } }));
  const r = { img: c, sube: q[2], mece: q[3], talla: q[4] }; sellos.set(valor, r); return r;
}

/** El dibujo de una partícula, para enseñarla en el armario. */
export const dibujo = (valor) => (CARAS[valor] ? cara(valor) : sello(valor).img).toDataURL();

export class Muneco {
  constructor(marco, { quieto = false } = {}) {
    this.quieto = quieto; this.giro = -.42; this.alza = .06; this.motas = []; this.estela = null; this.mascota = null; this.t0 = performance.now(); this.ultimo = this.t0;
    this.c3 = Object.assign(document.createElement('canvas'), { className: 'muneco' }); this.c2 = Object.assign(document.createElement('canvas'), { className: 'motas' }); this.c2.setAttribute('aria-hidden', 'true');
    this.c3.setAttribute('role', 'img'); this.c3.setAttribute('aria-label', 'Tu personaje. Arrastra para girarlo.'); marco.append(this.c3, this.c2); this.g2 = this.c2.getContext('2d');
    const gl = this.gl = this.c3.getContext('webgl', { alpha: true, antialias: true }); if (gl) this.prepara();
    let x = null, y; this.c3.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; this.c3.setPointerCapture(e.pointerId); });
    this.c3.addEventListener('pointermove', (e) => { if (x === null) return; this.giro += (e.clientX - x) * .011; this.alza = Math.max(-.4, Math.min(.5, this.alza + (e.clientY - y) * .006)); x = e.clientX; y = e.clientY; });
    for (const f of ['pointerup', 'pointercancel']) this.c3.addEventListener(f, () => { x = null; });
    const mide = () => { const k = Math.min(2, devicePixelRatio || 1); for (const c of [this.c3, this.c2]) { c.width = Math.max(1, c.clientWidth * k); c.height = Math.max(1, c.clientHeight * k); } this.k = k; }; new ResizeObserver(mide).observe(marco); mide();
    this.visible = false; new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.arranca(); }).observe(marco); document.addEventListener('visibilitychange', () => this.arranca());
    this.viste(skinDeCasa(), false);
  }

  prepara() {
    const gl = this.gl, p = gl.createProgram(); for (const [t, f] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); gl.useProgram(p); this.um = gl.getUniformLocation(p, 'm'); this.uv = gl.getUniformLocation(p, 'v'); this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    [['p', 3, 0], ['t', 2, 12], ['n', 3, 20]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.DEPTH_TEST);
  }

  /** @param fina brazos de tres píxeles */
  viste(imagen, fina) {
    const gl = this.gl; if (!gl) return; const b = fina ? 3 : 4; this.piezas = []; const todo = [];
    // Cada pieza cuelga de su articulación: x, y del giro y qué extremidad es.
    const pieza = (x, y, papel, ...cajas) => { const ini = todo.length / 8; for (const q of cajas) todo.push(...caja(...q)); this.piezas.push({ x, y, papel, ini, n: todo.length / 8 - ini }); };
    pieza(0, 24, 'cabeza', [0, 0, 8, 8, 8, 0, 0], [32, 0, 8, 8, 8, 0, .5]); pieza(0, 12, 'cuerpo', [16, 16, 8, 12, 4, 0, 0], [16, 32, 8, 12, 4, 0, .25]);
    pieza(-4 - b / 2, 22, 'brazoD', [40, 16, b, 12, 4, -10, 0], [40, 32, b, 12, 4, -10, .25]); pieza(4 + b / 2, 22, 'brazoI', [32, 48, b, 12, 4, -10, 0], [48, 48, b, 12, 4, -10, .25]);
    pieza(-2, 12, 'piernaD', [0, 16, 4, 12, 4, -12, 0], [0, 32, 4, 12, 4, -12, .25]); pieza(2, 12, 'piernaI', [16, 48, 4, 12, 4, -12, 0], [0, 48, 4, 12, 4, -12, .25]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(todo), gl.STATIC_DRAW); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
  }
  async ponSkin(url, fina) { try { this.viste(url ? await lienzo(url) : skinDeCasa(), url ? fina : false); } catch { this.viste(skinDeCasa(), false); } }

  ponEstela(valor) { this.estela = valor; }
  estalla(valor, n = 46) { const s = sello(valor); for (let i = 0; i < n; i++) this.motas.push({ s, x: (Math.random() - .5) * .34, y: .25 + Math.random() * .55, vx: (Math.random() - .5) * .34, f: Math.random() * 6, vida: 0, dura: .9 + Math.random() * 1.2 }); }

  arranca() { if (this.corre || !this.visible || document.hidden) return; this.corre = true; this.ultimo = performance.now(); requestAnimationFrame((t) => this.paso(t)); }
  paso(t) {
    if (!this.visible || document.hidden) { this.corre = false; return; }
    const dt = Math.min(.05, (t - this.ultimo) / 1000); this.ultimo = t; if (this.gl) this.dibuja((t - this.t0) / 1000); this.salpica(dt); requestAnimationFrame((x) => this.paso(x));
  }
  dibuja(t) {
    const gl = this.gl, w = this.c3.width, h = this.c3.height; gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Perspectiva por cámara: gira alrededor del centro del cuerpo.
    const f = 1 / Math.tan(.29), a = w / h, z0 = 10, z1 = 200, lejos = 66 * Math.max(1, .62 / a), ca = Math.cos(this.alza), sa = Math.sin(this.alza), cg = Math.cos(this.giro), sg = Math.sin(this.giro), alto = 16;
    const V = [cg, sa * sg, -ca * sg, 0, 0, ca, sa, 0, sg, -sa * cg, ca * cg, 0, 0, -ca * alto, -sa * alto - lejos, 1], P = [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z1 + z0) / (z0 - z1), -1, 0, 0, 2 * z1 * z0 / (z0 - z1), 0], M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[c * 4 + r] += P[k * 4 + r] * V[c * 4 + k];
    gl.uniformMatrix4fv(this.uv, false, M);
    const v = this.quieto ? 0 : Math.sin(t * 1.7), giros = { cabeza: [this.quieto ? 0 : Math.sin(t * .6) * .05, 0], cuerpo: [0, 0], brazoD: [v * .1, -.05 - .02 * v], brazoI: [-v * .1, .05 + .02 * v], piernaD: [-v * .03, 0], piernaI: [v * .03, 0] };
    for (const p of this.piezas) { const [rx, rz] = giros[p.papel], cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz); gl.uniformMatrix4fv(this.um, false, [cz, cx * sz, sx * sz, 0, -sz, cx * cz, sx * cz, 0, 0, -sx, cx, 0, p.x, p.y, 0, 1]); gl.drawArrays(gl.TRIANGLES, p.ini, p.n); }
  }
  salpica(dt) {
    const g = this.g2, w = this.c2.width, h = this.c2.height, k = this.k; g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    if (this.estela && Math.random() < dt * 16) { const s = sello(this.estela), cae = s.sube < 0; this.motas.push({ s, x: (Math.random() - .5) * .3, y: cae ? .55 + Math.random() * .3 : .1 + Math.random() * .3, vx: (Math.random() - .5) * .04, f: Math.random() * 6, vida: 0, dura: 1.3 + Math.random() * 1.1 }); }
    this.motas = this.motas.filter((m) => (m.vida += dt) < m.dura);
    for (const m of this.motas) { const q = m.vida / m.dura, lado = 8 * m.s.talla * k * (1 - q * .35), x = w * (.5 + m.x + m.vx * q) + Math.sin(m.f + m.vida * 2.4) * m.s.mece * k, y = h * (1 - m.y) - m.s.sube * m.vida * k * 1.6; g.globalAlpha = Math.min(1, m.vida * 6, (1 - q) * 2.2); g.drawImage(m.s.img, Math.round(x - lado / 2), Math.round(y - lado / 2), lado, lado); }
    g.globalAlpha = 1;
    if (this.mascota) { const lado = 8 * Math.max(5, Math.round(w / k / 62)) * k, s = this.quieto ? 0 : Math.sin(this.ultimo / 620); g.drawImage(cara(this.mascota), Math.round(w * .79 - lado / 2), Math.round(h * .42 + s * 7 * k), lado, lado); }
  }
}
