// El móvil como segundo paso. El secreto se queda en este teléfono: con él se hacen los códigos, haya o no conexión.
const $ = (s) => document.querySelector(s), vista = $('#vista'), CLAVE = 'rmc-movil';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
// En iPhone, la página añadida al inicio guarda sus datos aparte de Safari: hay que enlazar ya desde el icono.
const iphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
let api = local ? '' : null, yo = null, pantalla = '', aviso = '', desfase = 0, visto = false, listo = false, hasta = 0;
try { yo = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* navegador sin almacenamiento */ }
const guarda = (v) => { yo = v; try { v ? localStorage.setItem(CLAVE, JSON.stringify(v)) : localStorage.removeItem(CLAVE); return true; } catch { return false; } };

// --- Códigos de 6 cifras (RFC 6238) y firmas, con el reloj del servidor.
const ahora = () => Date.now() + desfase, paso = () => Math.floor(ahora() / 30000);
function bytes(b32) { let v = 0, n = 0; const o = []; for (const c of b32) { v = (v << 5 | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c)) & 0xffff; n += 5; if (n >= 8) { n -= 8; o.push(v >> n & 255); } } return new Uint8Array(o); }
async function hmac(datos) {
  const k = await crypto.subtle.importKey('raw', bytes(yo.secreto), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, datos));
}
async function codigo(p = paso()) {
  const d = new DataView(new ArrayBuffer(8)); d.setBigUint64(0, BigInt(p));
  const h = await hmac(d.buffer), o = h[19] & 15;
  return String(((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1000000).padStart(6, '0');
}
// Cada código vale una vez: si el de ahora ya se ha gastado, el servidor acepta también el siguiente.
const libre = () => Math.max(paso(), (yo.gastado ?? 0) + 1);
const firma = async (texto) => [...await hmac(new TextEncoder().encode(texto))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function pide(ruta, datos) {
  let r;
  try { r = await fetch(`${api}/api/movil/${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout(15000) }); } catch { throw new Error('No hay conexión con el servidor. Inténtalo dentro de un rato.'); }
  const j = await r.json().catch(() => ({}));
  if (j.hora) desfase = j.hora - Date.now();
  if (!r.ok) throw Object.assign(new Error(j.error ?? 'Algo ha fallado. Inténtalo otra vez.'), { estado: r.status });
  return j;
}

// --- Pantallas. Solo se redibuja al cambiar de una a otra.
function pinta(cual, html) { if (pantalla === cual) return false; pantalla = cual; vista.innerHTML = html; return true; }
const error = (t) => { const e = $('#error'); if (e) { e.textContent = t; e.hidden = !t; } };
const olvidar = () => { if (confirm('¿Olvidar tu cuenta en este móvil?\n\nSi no la has quitado antes en el juego con /movil quitar, no podrás entrar hasta que te ayude el staff.')) { guarda(null); listo = false; dibuja(); } };
const guardar = () => `<a class="boton linea" href="otpauth://totp/ResidentesMC:${encodeURIComponent(yo.nick)}?secret=${yo.secreto}&issuer=ResidentesMC">Guardar una copia en mi app de códigos</a>`;

function entrada() {
  if (!pinta('entrada', `<h1>Protege tu cuenta con este móvil</h1><p>Para entrar al servidor habrá que tocar un número aquí. Aunque alguien sepa tu contraseña, no podrá entrar.</p>${iphone ? '<p><b>En iPhone, primero:</b> pulsa Compartir, «Añadir a pantalla de inicio», y sigue desde ese icono. Así no se borra.</p>' : ''}
    <form id="f"><label>Tu nombre en Minecraft<input id="nick" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="16" required></label>
    <label>Tu contraseña del servidor<input id="clave" type="password" autocomplete="current-password" maxlength="64" required></label>
    <p class="error" id="error" role="alert" hidden></p><button>Enlazar este móvil</button></form><p>Si estás en directo, no enseñes la pantalla del móvil.</p>`)) return;
  if (aviso) { error(aviso); aviso = ''; }
  $('#f').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#f button'); b.disabled = true; error('');
    try {
      const a = await pide('enlazar', { nick: $('#nick').value.trim(), clave: $('#clave').value });
      if (!guarda({ nick: a.nick, secreto: a.secreto, enlazado: false })) throw new Error('Este navegador no deja guardar nada. Sal del modo privado y prueba otra vez.');
      dibuja();
    } catch (x) { error(x.message); b.disabled = false; }
  };
}
function falta() {
  if (!pinta('falta', `<h1>Un paso más, ${esc(yo.nick)}</h1><p>Entra al servidor y escribe en el chat:</p><p class="orden"><code id="orden"></code></p><progress max="30" id="tiempo" aria-label="Tiempo que le queda al código"></progress>
    <p>El código cambia cada 30 segundos y vale una vez. Al escribirlo, esta página lo notará sola.</p><p class="error" id="error" role="alert" hidden></p><button class="texto" id="otra">Empezar de nuevo</button>`)) return;
  $('#otra').onclick = () => { guarda(null); dibuja(); };
}
function tranquilo() {
  if (!pinta('tranquilo', `<p class="luz" id="luz">Conectando…</p><h1>${esc(yo.nick)}, tu cuenta está protegida</h1><p>Deja esta página abierta y entra al servidor. Cuando pongas tu contraseña, aquí saldrá el aviso.</p>
    <p class="codigo" id="codigo" hidden></p><progress max="30" id="tiempo" aria-label="Tiempo que le queda al código" hidden></progress>
    <button class="linea" id="ver">Ver mi código de 6 números</button><p class="bien" id="hecho" hidden></p>${guardar()}
    <p>Guarda la copia: si borras los datos del navegador, es lo único que te deja entrar.</p><button class="texto" id="olvida">Olvidar este móvil</button>`)) return;
  visto = false;
  $('#ver').onclick = () => { visto = !visto; $('#codigo').hidden = $('#tiempo').hidden = !visto; $('#ver').textContent = visto ? 'Ocultar el código' : 'Ver mi código de 6 números'; reloj(); };
  $('#olvida').onclick = olvidar;
  if (aviso) { $('#hecho').textContent = aviso; $('#hecho').hidden = false; aviso = ''; }
}
function pregunta(p) {
  if (!pinta('pide' + p.numeros, `<h1>¿Eres tú quien entra?</h1><p>Alguien ha puesto bien la contraseña de <b>${esc(yo.nick)}</b> ${p.conocida ? 'desde una conexión que ya has usado.' : '<b class="error">desde una conexión nueva.</b>'}</p>
    <p>Toca el número que ves en <b>tu</b> pantalla del juego:</p><div class="numeros">${p.numeros.map((n) => `<button data-n="${Number(n)}">${Number(n)}</button>`).join('')}</div>
    <p class="error" id="error" role="alert" hidden></p><button class="no" data-n="-1">No soy yo</button>`)) return;
  navigator.vibrate?.([120, 80, 120]);
  for (const b of vista.querySelectorAll('[data-n]')) b.onclick = () => responde(Number(b.dataset.n));
}
async function responde(numero) {
  for (const b of vista.querySelectorAll('button')) b.disabled = true;
  try {
    while (libre() > paso() + 1) { error('Un momento…'); await new Promise((r) => setTimeout(r, 500)); }
    const p = paso(), c = libre(), a = await pide('responder', { nick: yo.nick, paso: String(p), firma: await firma(`responder|${p}|${numero}`), numero, codigo: await codigo(c) });
    if (a.aprobado) guarda({ ...yo, gastado: c });
    aviso = a.aprobado ? 'Hecho: ya puedes seguir en el juego.' : 'Entrada rechazada. Si no eras tú, cambia tu contraseña con /changepassword.';
  } catch (x) { aviso = x.message; }
  hasta = Date.now() + 1500; pantalla = ''; tranquilo();
}
async function reloj() {
  const p = paso(), t = $('#tiempo'); if (!yo || !t || t.hidden) return;
  t.value = 30 - ahora() / 1000 % 30;
  const c = await codigo(p);
  if ($('#orden')) $('#orden').textContent = '/movil ' + c;
  if ($('#codigo') && visto) $('#codigo').textContent = c.slice(0, 3) + ' ' + c.slice(3);
}
function dibuja() { if (!yo) entrada(); else if (!yo.enlazado) falta(); else if (!pantalla.startsWith('pide')) tranquilo(); reloj(); }

async function mira() {
  if (yo && !document.hidden && Date.now() > hasta) {
    const quien = yo;
    try {
      const p = paso(), a = await pide('espera', { nick: yo.nick, paso: String(p), firma: await firma('espera|' + p) });
      if (yo !== quien || Date.now() < hasta) return;
      if (a.desenlazado) {
        // La primera vez puede ser solo el reloj del móvil, que ya se ha corregido con esta respuesta.
        if (listo === 'dudoso') { if (yo.enlazado) { const l = $('#luz'); if (l) { l.textContent = 'Esta cuenta ya no usa este móvil.'; l.className = 'luz mal'; } } else { guarda(null); aviso = 'El código caducó. Enlaza otra vez el móvil.'; dibuja(); } } else listo = 'dudoso';
        return;
      }
      listo = true;
      if (a.enlazado && !yo.enlazado) { guarda({ ...yo, enlazado: true, gastado: paso() }); aviso = '¡Móvil enlazado!'; }
      if (a.pide) pregunta(a.pide); else { if (pantalla.startsWith('pide')) pantalla = ''; dibuja(); }
      const l = $('#luz'); if (l) { l.textContent = 'Conectado con el servidor'; l.className = 'luz'; }
    } catch (x) { const l = $('#luz'); if (l) { l.textContent = 'Sin conexión: usa el código de 6 números.'; l.className = 'luz mal'; } else error(x.message); }
  }
}
async function vigila() { try { await mira(); } finally { setTimeout(vigila, 2000); } }

if (api === null) { try { api = (await (await fetch('datos/tienda.json', { cache: 'no-cache' })).json()).ajustes.api.replace(/\/$/, ''); } catch { api = ''; } }
dibuja(); setInterval(reloj, 1000); vigila();
