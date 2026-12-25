// La apertura: una luz recorre el aro del emblema, prende, el centro estalla y el portal crece hasta que entras en la ciudad.
// El fuego es un sombreador de WebGL; las chispas, un lienzo 2D. Sin WebGL queda el portal con las chispas.

const limite = (v) => Math.min(1, Math.max(0, v));
const tramo = (a, b, v) => { const k = limite((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const pico = (en, ancho, v) => Math.exp(-(((v - en) / ancho) ** 2));

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 C;uniform float K,R,W,T,L,H,F,S,A,G,I,D;
float az(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(az(i),az(i+vec3(1,0,0)),f.x),mix(az(i+vec3(0,1,0)),az(i+vec3(1,1,0)),f.x),f.y),mix(mix(az(i+vec3(0,0,1)),az(i+vec3(1,0,1)),f.x),mix(az(i+vec3(0,1,1)),az(i+vec3(1,1,1)),f.x),f.y),f.z);}
float capas(vec3 p){return ruido(p)*.52+ruido(p*2.1+3.)*.27+ruido(p*4.3+7.)*.21;}
float cometa(float g,float t){float d=mod(t-g,6.2831853);return exp(-d*2.6);}
void main(){
 vec2 q=gl_FragCoord.xy*K-C;float r=max(length(q),1.),s=r/R;vec2 u=q/r;
 float g=T*.55+(s-1.)*2.2;vec2 v=mat2(cos(g),-sin(g),sin(g),cos(g))*u;
 float n=capas(vec3(v*3.2+20.,s*3.-T*1.1)),m=capas(vec3(v*9.+40.,s*8.-T*2.6));
 float d=(r-R)/W-(n-.5)*1.5*H,e=abs(d);
 float a=atan(abs(q.x),q.y)/3.14159265,luz=smoothstep(L+.012,L-.045,a);
 // Nucleo al blanco, halo naranja y lenguas hacia fuera.
 float nucleo=exp(-e*e*9.),halo=.22/(e+.22)*exp(-e*.42);
 float lengua=d>0.?pow(max(0.,n*m*3.4),1.7)*exp(-d*.62/(.25+H)):0.;
 float dentro=d<0.?exp(d*1.1)*(.35+n):0.;
 vec3 c=vec3(1.,.93,.74)*nucleo*1.7+vec3(1.,.42,.07)*halo*1.15+mix(vec3(1.,.2,.03),vec3(1.,.72,.24),m)*lengua*2.6*H+vec3(.16,.9,.82)*dentro*.55*H;
 c*=luz*(.3+.7*H);
 // La cabeza de la luz mientras recorre el aro.
 float arco=(a-L)*3.14159265*R/W;c+=vec3(1.,.86,.55)*exp(-arco*arco*.16-d*d*.9)*3.2*step(.004,L)*step(L,1.06);
 // En reposo, dos destellos que dan vueltas.
 float w=atan(q.x,q.y)+3.14159265;c+=vec3(1.,.68,.28)*(cometa(w,T*1.1)+cometa(w,T*1.1+3.14159))*exp(-e*e*3.)*I;
 // Rayos, onda y estallido.
 float rayo=pow(ruido(vec3(v*7.+60.,T*.35)),2.4)*exp(-max(d,0.)*.13)*smoothstep(-1.,1.,d);c+=vec3(1.,.55,.16)*rayo*G*1.3;
 float o=(r-S)/(W*.55);c+=vec3(1.,.74,.4)*exp(-o*o)*A;
 // El filo del hueco mientras se abre.
 if(D>0.){float h=abs(r-D+(m-.5)*W*1.6)/W;c+=vec3(1.,.9,.66)*exp(-h*h*5.)*1.9+vec3(1.,.4,.08)*.3/(h+.3)*exp(-h*.5)*1.4;}
 c+=mix(vec3(1.,.5,.14),vec3(1.,.95,.82),exp(-s*s*3.))*exp(-s*s*1.5)*F*3.;
 gl_FragColor=vec4(1.-exp(-c*1.25),1.);}`;

function fuego(lienzo) {
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const p = gl.createProgram();
  for (const [t, f] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('Sin fuego en la portada:', gl.getProgramInfoLog(p)); return null; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries([...'CKRWTLHFSAGID'].map((n) => [n, gl.getUniformLocation(p, n)]));
  return (v, alto, caja) => {
    gl.viewport(0, 0, lienzo.width, lienzo.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    // En reposo solo se calcula el trozo del aro.
    if (caja) { gl.enable(gl.SCISSOR_TEST); const l = caja / v.K; gl.scissor(Math.floor(v.x / v.K - l), Math.floor((alto - v.y) / v.K - l), Math.ceil(l * 2), Math.ceil(l * 2)); }
    gl.uniform2f(u.C, v.x, alto - v.y); for (const n of 'KRWTLHFSAGID') gl.uniform1f(u[n], v[n]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** @param lee  devuelve cuánto se ha bajado, de 0 a 1 */
export function apertura({ portal, lee, quieto }) {
  const $ = (s) => portal.querySelector(s), fijo = $('.portal-fijo'), emblema = $('.emblema'), ciudad = $('.ciudad'), foto = $('.ciudad img'), cAro = $('#aro'), cChi = $('#chispas');
  const pon = (n, v) => portal.style.setProperty(n, v.toFixed(4));
  const clases = (p) => { portal.classList.toggle('abriendo', p > .33); portal.classList.toggle('abierto', p >= .999); };
  // El giro y la entrada los mueve quien baja, así que van siempre. Con las animaciones del sistema apagadas se quitan el temblor y el destello fuerte.
  const brio = quieto ? 0 : 1;

  const g = cChi.getContext('2d'), quema = fuego(cAro); if (!quema) cAro.remove();
  let W, H, k, K, x0, y0, r0, tope, visto = lee(), antes = visto, corre = false, cerca = true, reloj = 0, t = 0, nitidez = 520000, lentos = 0, chispas = [];
  const mide = () => {
    W = fijo.clientWidth; H = fijo.clientHeight; k = Math.min(1.5, devicePixelRatio || 1);
    // El fuego es difuso: con menos puntos se ve igual y no pesa.
    K = Math.max(1, Math.sqrt(W * H / nitidez)); cAro.width = Math.ceil(W / K); cAro.height = Math.ceil(H / K); cChi.width = W * k; cChi.height = H * k;
    // Dónde cae el aro dentro del dibujo, medido sobre la imagen de 1100 × 1100.
    const l = emblema.offsetWidth; x0 = emblema.offsetLeft; y0 = emblema.offsetTop + l * .0055; r0 = l * .431; tope = Math.hypot(W, H) / 2 * 1.16;
  };

  function nace(x, y, R, arco, fuerza) {
    const a = (Math.random() * 2 - 1) * Math.PI * arco, sx = Math.sin(a), sy = -Math.cos(a), giro = 160 + Math.random() * 420 * fuerza, sale = (Math.random() - .18) * 330 * fuerza;
    chispas.push({ x: x + sx * R, y: y + sy * R, vx: -sy * giro + sx * sale, vy: sx * giro + sy * sale, v: 0, d: .45 + Math.random() * 1.15, l: .7 + Math.random() * 2, f: Math.random() < .09 });
  }
  function pinta(p, dt) {
    const luz = 1.09 * tramo(.015, .25, p), calor = tramo(.05, .33, p), abre = tramo(.345, .47, p), crece = tramo(.45, .97, p), final = 1 - tramo(.9, .995, p), flash = pico(.365, .042, p) * (brio || .3);
    const R = r0 * (tope / r0) ** (crece ** 1.25), x = x0 + (W / 2 - x0) * crece, y = y0 + (H / 2 - y0) * crece, temblor = (calor * (1 - abre) * 2.2 + flash * 9) * brio;
    pon('--s', tramo(.02, .17, p)); pon('--n', calor); pon('--o', crece); clases(p);
    emblema.style.transform = `translate(${((x - x0) + (Math.random() - .5) * temblor).toFixed(1)}px,${((y - y0) + (Math.random() - .5) * temblor).toFixed(1)}px) scale(${(1 + calor * .035 + (R / r0 - 1) * 1.1).toFixed(4)}) rotate(${(-160 * tramo(.27, .62, p)).toFixed(2)}deg)`;
    emblema.style.opacity = 1 - tramo(.4, .62, p); emblema.style.filter = p > .01 ? `brightness(${(1 + calor * .35 + flash * 1.6).toFixed(3)})` : '';
    // El hueco va un pelo por dentro del fuego, para que el borde nunca se vea recortado.
    const hueco = R * (abre + .035 * Math.sin(abre * Math.PI)); ciudad.style.clipPath = p > .985 ? 'none' : `circle(${hueco.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    foto.style.transformOrigin = `${x}px ${y}px`;
    // Por el hueco la ciudad llega dando vueltas; al entrar, se viene encima.
    foto.style.transform = `scale(${(1.12 + .2 * tramo(.36, .97, p) + .5 * pico(.52, .15, p)).toFixed(4)}) rotate(${(-150 * (1 - tramo(.33, .65, p))).toFixed(3)}deg)`;
    if (quema && p < .999) {
      const onda = limite((p - .355) / .2);
      quema({ x, y, K, R, W: Math.max(9, r0 * .05) * (1 + crece * 1.5), T: t + p * 11, L: luz, H: calor * final, F: flash * .9, S: r0 * (.2 + onda * 3.4), A: onda > 0 && onda < 1 ? (1 - onda) ** 1.5 * 1.5 : 0, G: tramo(.12, .36, p) * (1 - tramo(.62, .92, p)), I: .85 * (1 - tramo(.02, .2, p)), D: abre > 0 && abre < 1 ? R * abre : 0 }, H, p < .004 ? r0 * 1.35 : 0);
      cAro.style.opacity = final;
    }
    // Chispas: saltan del aro ya encendido, más cuanto más deprisa se baja.
    const prisa = Math.min(1, Math.abs(p - antes) / Math.max(dt, .001) * 1.4); antes = p;
    if (p < .97 && chispas.length < 420) { let n = (calor * 90 + prisa * 260 * (p > .01) + flash * 700) * dt * final; n = Math.floor(n) + (Math.random() < n % 1); while (n-- > 0) nace(x, y, R, Math.min(1, luz + .01), .55 + calor * .6 + flash); }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (!chispas.length) return;
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    chispas = chispas.filter((c) => (c.v += dt) < c.d);
    for (const c of chispas) {
      const q = c.v / c.d, roce = Math.exp(-dt * 1.5); c.vx *= roce; c.vy = c.vy * roce + 300 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
      g.globalAlpha = (1 - q) ** 1.3; g.strokeStyle = c.f ? '#7ff5e6' : q < .25 ? '#fff4d2' : q < .6 ? '#ffc05a' : '#ff6a2a'; g.lineWidth = c.l * (1 - q * .6);
      g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x - c.vx * .034, c.y - c.vy * .034); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function paso(ahora) {
    if (!cerca || document.hidden) { corre = false; return; }
    const real = Math.min(.25, (ahora - reloj) / 1000), dt = Math.min(.05, real); reloj = ahora; t += dt;
    // Si el equipo no llega a 40 imágenes por segundo, el fuego se calcula con menos puntos. Un parón largo es del navegador, no del equipo.
    lentos = real > .12 ? 0 : real > .025 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 12 && nitidez > 70000) { nitidez *= .55; lentos = 0; mide(); }
    const meta = lee(); visto += (meta - visto) * (1 - Math.exp(-real * 9)); if (Math.abs(meta - visto) < .0004) visto = meta;
    pinta(visto, dt); requestAnimationFrame(paso);
  }
  const arranca = () => { if (corre || !cerca || document.hidden) return; corre = true; reloj = performance.now(); requestAnimationFrame(paso); };
  mide(); pinta(visto, .016); new ResizeObserver(() => { mide(); pinta(visto, .016); }).observe(fijo);
  new IntersectionObserver(([e]) => { cerca = e.isIntersecting; if (!cerca) { visto = antes = lee(); chispas = []; pinta(visto, .016); } arranca(); }).observe(portal);
  document.addEventListener('visibilitychange', arranca); arranca();
  return () => {};
}
