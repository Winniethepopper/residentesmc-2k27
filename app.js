// Todo lo que se ve sale de datos/tienda.json, que se cambia desde el panel.
import { abreVestidor } from './vestidor.js?v=5';
import { apertura } from './apertura.js?v=4';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const limite = (v) => Math.min(1, Math.max(0, v));
const color = (c) => /^#[0-9a-f]{6}$/i.test(c) ? c : '#f0a830';
const enlace = (u) => /^https:\/\//i.test(u ?? '') ? u : '';
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

const datos = await (await fetch('datos/tienda.json', { cache: 'no-cache' })).json();
const { ajustes: aj, textos } = datos;
const rangos = datos.rangos.filter((r) => r.visible !== false);
const precio = (n) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(+n) ? 0 : 2, maximumFractionDigits: 2 }) + ' ' + (aj.moneda || '€');
// En el ordenador del servidor la conexión es la propia web; publicada, la dirección que ponga el panel.
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
const api = enlace(aj.api).replace(/\/$/, '') || (local ? location.origin : null);

// Igual que en el juego: versalitas y degradado hacia el color del rango (Ranks.java).
const MAY = 'abcdefghijklmnopqrstuvwyz', VER = [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡʏᴢ'];
const versalitas = (t) => [...t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')].map((c) => VER[MAY.indexOf(c)] ?? c).join('');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const brillo = (texto, a, b) => { const l = [...texto]; return `<span>${l.map((c, i) => `<i style="font-style:normal;color:rgb(${mezcla(a, b, i / Math.max(1, l.length - 1))})">${esc(c)}</i>`).join('')}</span>`; };
const enTab = (r, nick) => { const base = rgb(color(r.color)), claro = mezcla(base, [255, 255, 255], .6); return brillo('★ ' + versalitas(r.prefijo), claro, base) + brillo(nick || 'TuNick', claro, mezcla(claro, base, .25)); };

// --- Contenido
$$('[data-t]').forEach((e) => { e.textContent = textos[e.dataset.t] ?? ''; });
$('#cifras').innerHTML = datos.cifras.map((c) => `<div class="cifra"><b data-n="${Number(c.valor)}">${Number(c.valor).toLocaleString('es-ES')}</b><span>${esc(c.texto)}</span></div>`).join('');
$('#listaVida').innerHTML = (datos.vida ?? []).map((v) => `<article class="sube"><h3>${esc(v.titulo)}</h3><p>${esc(v.texto)}</p></article>`).join('');
$('#pasos').innerHTML = (datos.pasos ?? []).map((v) => `<li class="sube"><h3>${esc(v.titulo)}</h3><p>${esc(v.texto)}</p></li>`).join('');
for (const [caja, lista] of [['#vida', datos.vida], ['#lugares', datos.lugares], ['#entrar', datos.pasos]]) $(caja).hidden = !lista?.length;
const foto = (u) => /^assets\/[a-z0-9_-]+\.(webp|png|jpg)$/i.test(u) ? u : 'assets/plaza.webp';
$('#vistas').innerHTML = (datos.lugares ?? []).map((l, i) => `<img src="${foto(l.imagen)}" alt="${esc(l.titulo)}" width="1280" height="720" loading="lazy" ${i ? '' : 'class="ver"'}>`).join('');
$('#paradas').innerHTML = (datos.lugares ?? []).map((l, i) => `<button type="button" aria-pressed="${!i}"><b>${esc(l.titulo)}</b><span>${esc(l.texto)}</span></button>`).join('');
$$('#paradas button').forEach((b, i, todos) => { b.onclick = () => { todos.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); $$('#vistas img').forEach((x, j) => x.classList.toggle('ver', i === j)); }; });
$('#velas').innerHTML = rangos.map((r, i) => {
  const p = rangos.length > 1 ? i / (rangos.length - 1) : 1;
  return `<article class="vela sube" style="--color:${color(r.color)};--alto:${Math.round(70 + p * 150)}px;--f:${(1 + p * .8).toFixed(2)};--d:-${(i * .37).toFixed(2)}s">
    <div class="altar" aria-hidden="true"><div class="cera"><div class="llama"></div></div></div>
    <div class="vela-cuerpo"><h3>${esc(r.nombre)}</h3><p class="lema">${esc(r.lema)}</p>
    <div class="tab" data-tab="${i}" aria-label="Así se ve en la lista de jugadores"></div>
    <ul>${r.ventajas.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
    <div class="compra-fila"><span class="precio">${precio(r.precio)}</span><button class="boton" type="button" data-compra="${i}" ${aj.tiendaAbierta ? '' : 'disabled'}>${aj.tiendaAbierta ? 'Comprar' : 'Tienda cerrada'}</button></div></div>
  </article>`;
}).join('');
const kits = (datos.kits ?? []).filter((k) => k.visible !== false);
$('#kits').hidden = !kits.length;
// Lo exclusivo se escribe «Nombre: lo que hace».
const reliquia = (v) => { const [, n, t] = /^([^:]+):\s*(.+)$/.exec(v) ?? [, v, '']; return `<li><b>${esc(n)}</b>${t ? ' ' + esc(t[0].toUpperCase() + t.slice(1)) : ''}</li>`; };
$('#estante').innerHTML = kits.map((k, i) => {
  const unico = k.exclusivo?.length ? `<p class="sello">Solo en este kit</p><ul class="reliquias">${k.exclusivo.map(reliquia).join('')}</ul>` : '', joya = !!k.imagen;
  const poderes = k.poderes?.length ? `<ol class="poderes">${k.poderes.map((v) => { const [n, t] = v.split(/:\s*/, 2); return `<li><b>${esc(n)}</b><span>${esc(t ?? '')}</span></li>`; }).join('')}</ol>` : '';
  const compra = `<div class="compra-fila"><span class="precio">${precio(k.precio)}</span><button class="boton${joya ? '' : ' linea'}" type="button" data-kit="${i}" ${aj.tiendaAbierta ? '' : 'disabled'}>${aj.tiendaAbierta ? 'Comprar' : 'Tienda cerrada'}</button></div>`;
  const lista = `<ul>${k.contenido.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>`, cabeza = `<h3>${esc(k.nombre)}</h3><p class="lema">${esc(k.lema)}</p>`;
  return `<article class="kit sube${joya ? ' joya' : unico ? ' grande' : ''}" style="--color:${color(k.color)}">${joya ? `<figure><img src="${esc(k.imagen)}" alt="Personaje con la armadura exclusiva de este kit, de frente y de espaldas" width="1000" height="560" loading="lazy">${poderes}</figure><div class="ficha">${cabeza}${unico}${lista}${compra}</div>` : cabeza + unico + lista + compra}</article>`;
}).join('');
const niveles = (copia) => datos.niveles.map((n) => `<div class="nivel${copia ? ' copia' : ''}" ${copia ? 'aria-hidden="true"' : ''} style="--color:${color(n.color)}"><b>${esc(n.nombre)}</b><small>Nivel ${Number(n.nivel)}</small></div>`).join('');
$('#cinta').innerHTML = niveles(false) + niveles(true);
$('#listaNormas').innerHTML = datos.normas.map((n) => `<details><summary>${esc(n.titulo)}</summary><p>${esc(n.texto)}</p></details>`).join('');
const discord = enlace(aj.discord);
if (discord) $$('.js-discord').forEach((a) => { a.href = discord; a.target = '_blank'; a.rel = 'noopener'; });
else { $('#discord .js-discord').hidden = true; $('#sinDiscord').hidden = false; }
$('#version').textContent = aj.version ? 'Minecraft ' + aj.version : '';

let aviso;
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('ver'); clearTimeout(aviso); aviso = setTimeout(() => e.classList.remove('ver'), 2400); };
const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast('No se ha podido copiar: ' + t); } };
if (aj.ip) { const b = $('#ip'); b.hidden = false; b.textContent = aj.ip + ' · Copiar'; b.onclick = () => copiar(aj.ip, 'IP copiada'); }

// --- Nick de prueba
const nick = $('#nick');
const pintaNick = () => $$('[data-tab]').forEach((e) => { e.innerHTML = enTab(rangos[e.dataset.tab], nick.value.trim()); });
nick.addEventListener('input', pintaNick); pintaNick();

// --- Estado del servidor
let avisa = () => {};
async function estado() {
  const luz = $('#luz'), t = $('#estado');
  if (!api) { t.textContent = aj.ip ? 'Entra con la IP' : 'La dirección está en Discord'; return; }
  try {
    const e = await (await fetch(api + '/api/estado', { signal: AbortSignal.timeout(6000) })).json();
    avisa(!!e.vestidor); luz.className = e.encendido ? 'si' : 'no';
    t.textContent = e.encendido ? `${e.jugadores} de ${e.maximo} jugadores conectados` : 'Servidor apagado ahora mismo';
  } catch { avisa(false); luz.className = ''; t.textContent = 'No se puede comprobar el estado'; }
}
abreVestidor({ api, quieto, toast, discord, alEntrar: (n) => { nick.value = n; pintaNick(); } }).then((f) => { avisa = f; estado(); }, () => { $('#vestidor').hidden = true; estado(); });
setInterval(() => document.hidden || estado(), 30000);

// --- Compra
const dlg = $('#compra'), cuerpo = $('#compraCuerpo');
const NICK = /^[A-Za-z0-9_]{3,16}$/;
dlg.addEventListener('close', () => document.body.classList.remove('quieto'));
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-compra]'); if (b) abrir(rangos[b.dataset.compra]); const k = e.target.closest('[data-kit]'); if (k) abrir({ ...kits[k.dataset.kit], nombre: 'Kit ' + kits[k.dataset.kit].nombre }); });
function abrir(r) {
  dlg.style.setProperty('--color', color(r.color));
  cuerpo.innerHTML = `<h2 id="compraTitulo">${esc(r.nombre)}</h2><p class="precio">${precio(r.precio)}</p>
    <form id="pedido"><div class="campo"><label for="pedidoNick">Tu nick de Minecraft</label><input id="pedidoNick" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(nick.value.trim())}"></div>
    ${r.prefijo ? '<div class="tab"></div>' : ''}<p class="error" role="alert"></p><button class="boton">Hacer el pedido</button></form><p class="pequeno">${esc(textos.tiendaLimite)}</p>`;
  const campo = $('#pedidoNick'), tab = $('.tab', cuerpo), error = $('.error', cuerpo);
  const pinta = () => { if (tab) tab.innerHTML = enTab(r, campo.value.trim()); }; campo.oninput = pinta; pinta();
  $('#pedido').onsubmit = async (e) => {
    e.preventDefault(); const n = campo.value.trim(), boton = $('button', e.target);
    if (!NICK.test(n)) { error.textContent = 'Escribe tu nick exacto: de 3 a 16 letras, números o guion bajo.'; campo.focus(); return; }
    boton.disabled = true; error.textContent = '';
    try {
      if (!api) return hecho(r, n, null);
      const x = await fetch(api + '/api/pedidos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nick: n, rango: r.id }), signal: AbortSignal.timeout(9000) });
      const j = await x.json(); if (!x.ok) throw new Error(j.error);
      hecho(r, n, j.codigo);
    } catch (x) { error.textContent = x.name === 'TimeoutError' || x instanceof TypeError ? 'No hay conexión con el servidor. Inténtalo dentro de un rato.' : x.message; boton.disabled = false; }
  };
  document.body.classList.add('quieto'); dlg.showModal();
}
function hecho(r, n, codigo) {
  // Sin conexión directa no hay código: el jugador copia el mensaje y el equipo apunta el pedido en el panel.
  const mensaje = `Pedido ResidentesMC 2K27${codigo ? ' ' + codigo : ''}: ${r.nombre} (${precio(r.precio)}) para ${n}`;
  const pago = enlace(r.enlacePago);
  cuerpo.innerHTML = `<h2 id="compraTitulo">${codigo ? 'Pedido apuntado' : 'Un paso más'}</h2><p>${esc(r.nombre)} para <b>${esc(n)}</b>, ${precio(r.precio)}.</p>
    <button class="codigo" type="button">${codigo ? esc(codigo) : 'Copiar mi pedido'}</button>
    <p>${pago ? 'Paga en la página segura y guarda este código: con él comprobamos el pago y te lo entregamos.' : esc(codigo ? textos.pasosPago : textos.pasosPago.replace('este código', 'tu pedido copiado'))}</p>
    ${codigo ? '<p class="pequeno" id="sigue">Pendiente de pago</p>' : ''}
    <div class="botones">${pago ? `<a class="boton" target="_blank" rel="noopener" href="${esc(pago)}">Ir a pagar</a>` : ''}${discord ? `<a class="boton linea" target="_blank" rel="noopener" href="${esc(discord)}">Abrir Discord</a>` : ''}</div>`;
  $('.codigo', cuerpo).onclick = () => copiar(mensaje, 'Pedido copiado');
  if (codigo) {
    const mira = setInterval(async () => {
      if (!dlg.open || !$('#sigue')) return clearInterval(mira);
      try { const j = await (await fetch(`${api}/api/pedidos/${codigo}`)).json(); if (j.texto) $('#sigue').textContent = j.texto; if (['entregado', 'cancelado', 'retirado'].includes(j.estado)) clearInterval(mira); } catch { /* se reintenta */ }
    }, 5000);
  }
}

// --- Movimiento
const barra = $('#barra'), portal = $('#portal'), cruce = $('#mundos');
const avance = (e) => { const b = e.getBoundingClientRect(); return limite(-b.top / (b.height - innerHeight)); };
// Un enlace del menú puede llevar a otra página: esos no señalan ningún apartado.
const deAqui = $$('.nav a').filter((a) => a.hash && $(a.hash)); deAqui.forEach((a) => { a.hidden = $(a.hash).hidden; });
const enlaces = deAqui.filter((a) => !a.hidden), destinos = enlaces.map((a) => $(a.hash));
const bajado = () => limite(avance(portal) / .9), mueve = apertura({ portal, lee: bajado, quieto });
let enCola = false;
function fotograma() {
  enCola = false;
  barra.classList.toggle('firme', scrollY > 30);
  mueve(); $('.portada').inert = bajado() > .12;
  cruce.style.setProperty('--c', limite((avance(cruce) - .2) / .55).toFixed(4));
  let actual = -1; destinos.forEach((d, i) => { if (d.getBoundingClientRect().top < innerHeight * .4) actual = i; });
  if (innerHeight + scrollY > document.documentElement.scrollHeight - 5) actual = enlaces.length - 1;
  enlaces.forEach((a, i) => i === actual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
const pide = () => { if (!enCola) { enCola = true; requestAnimationFrame(fotograma); } };
addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide); fotograma();

const ver = new IntersectionObserver((v) => v.forEach((x) => {
  if (!x.isIntersecting) return;
  ver.unobserve(x.target); x.target.classList.add('visto');
  const n = x.target.dataset.n; if (n === undefined || quieto) return;
  const ini = performance.now(), paso = (t) => { const k = Math.min(1, (t - ini) / 1300); x.target.textContent = Math.round(n * (1 - (1 - k) ** 3)).toLocaleString('es-ES'); if (k < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}), { threshold: .12 });
$$('.sube, [data-n]').forEach((e) => ver.observe(e));

const menu = $('#menu'), nav = $('#nav');
const cambiaMenu = (si) => { nav.classList.toggle('abierta', si); menu.setAttribute('aria-expanded', si); };
menu.onclick = () => cambiaMenu(!nav.classList.contains('abierta')); nav.onclick = () => cambiaMenu(false);

if (!quieto && matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.vela').forEach((v) => {
  v.addEventListener('pointermove', (e) => { const b = v.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; for (const [k, s] of [['--mx', x * 100 + '%'], ['--my', y * 100 + '%'], ['--rx', (.5 - y) * 4 + 'deg'], ['--ry', (x - .5) * 5 + 'deg']]) v.style.setProperty(k, s); });
  v.addEventListener('pointerleave', () => ['--mx', '--my', '--rx', '--ry'].forEach((k) => v.style.removeProperty(k)));
});

// Ascuas en la portada: ámbar por el lado de Velaria, almas en el centro y brasa por el Inframundo.
{
  const c = $('#ascuas'), g = c.getContext('2d'); let w, h, visible = true, corre = false;
  const nueva = (y) => { const x = Math.random(); return { x, y: y ?? 1.05, v: .0006 + Math.random() * .0016, r: 1 + Math.random() * 2.4, f: Math.random() * 7, c: x > .42 && x < .58 ? '79,209,197' : x < .5 ? '240,200,80' : '255,110,60' }; };
  const a = Array.from({ length: innerWidth < 700 ? 28 : 64 }, () => nueva(Math.random()));
  const mide = () => { w = c.width = c.clientWidth; h = c.height = c.clientHeight; }; mide(); addEventListener('resize', mide);
  const dibuja = () => {
    if (!visible || document.hidden) { corre = false; return; }
    g.clearRect(0, 0, w, h);
    a.forEach((p, i) => { p.y -= p.v; p.f += .03; if (p.y < -.03) { a[i] = nueva(); return; } g.fillStyle = `rgba(${p.c},${(.35 + .45 * Math.abs(Math.sin(p.f))).toFixed(2)})`; g.beginPath(); g.arc((p.x + Math.sin(p.f) * .006) * w, p.y * h, p.r, 0, 7); g.fill(); });
    requestAnimationFrame(dibuja);
  };
  const arranca = () => { if (!corre && visible && !document.hidden) { corre = true; requestAnimationFrame(dibuja); } };
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; arranca(); }).observe(c); document.addEventListener('visibilitychange', arranca);
}
