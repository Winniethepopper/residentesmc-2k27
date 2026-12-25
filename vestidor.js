// El vestidor: probarse todo sin cuenta, y con la cuenta del servidor ponérselo de verdad.
import { Muneco, dibujo } from './muneco.js?v=4';

const $ = (s, d = document) => d.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const HUECOS = { COLOR: 'Color del nombre', TITULO: 'Título', PREFIJO: 'Delante del nombre', SUFIJO: 'Detrás del nombre', PARTICULAS: 'Estela', ENTRADA: 'Al entrar', MUERTE: 'Al morir', RESURRECCION: 'Al resucitar', MASCOTA: 'Mascota' };
const PLANO = { ALIVE: 'Solo entre los vivos', DEAD: 'Solo en el Inframundo' };
const EFECTO = ['PARTICULAS', 'ENTRADA', 'MUERTE', 'RESURRECCION', 'MASCOTA'];
const CLAVE = 'rmc-vestidor', NOMBRE = 'rmc-nombre';

export async function abreVestidor({ api, quieto, toast, discord, alEntrar }) {
  const muestra = await (await fetch('datos/cosmeticos.json', { cache: 'no-cache' })).json();
  const muneco = new Muneco($('#tarima'), { quieto });
  // puesto: lo guardado en el juego. prueba: lo que solo se está mirando aquí (null = quitado).
  let catalogo = muestra, yo = null, puesto = {}, prueba = {}, hueco = 'COLOR', abierto = null, ocupado = false, sesion = null, nombre = '', busca = 0;
  try { sesion = sessionStorage.getItem(CLAVE); } catch { /* navegador sin almacenamiento */ }
  try { nombre = localStorage.getItem(NOMBRE) ?? ''; if (!/^\w{1,16}$/.test(nombre)) nombre = ''; } catch { /* igual */ }
  const guarda = (s) => { sesion = s; try { s ? sessionStorage.setItem(CLAVE, s) : sessionStorage.removeItem(CLAVE); } catch { /* igual */ } };
  const de = (id) => catalogo.find((c) => c.id === id);
  const suya = (c) => muestra.find((m) => m.id === c.id);
  // En el juego, los exclusivos llevan detrás el nombre de su rango: aquí ya se dice debajo.
  const corto = (c) => c.nombre.split(' · ')[0];
  const lleva = (h) => h in prueba ? prueba[h] : puesto[h] ?? null;

  async function pide(ruta, datos) {
    let r;
    try {
      r = await fetch(`${api}/api/${ruta}`, { method: datos ? 'POST' : 'GET', headers: { ...datos && { 'content-type': 'application/json' }, ...sesion && { authorization: 'Bearer ' + sesion } }, body: datos && JSON.stringify(datos), signal: AbortSignal.timeout(15000) });
    } catch { throw new Error('No hay conexión con el servidor. Inténtalo dentro de un rato.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401 && ruta !== 'entrar') fuera(); throw Object.assign(new Error(j.error ?? 'Algo ha fallado. Inténtalo otra vez.'), { status: r.status }); }
    return j;
  }
  function recibe(a) { yo = a; catalogo = a.cosmeticos; puesto = a.puesto; prueba = {}; abierto = true; }
  async function dentro(a) {
    recibe(a); pinta(); alEntrar(a.nick);
    try { const s = await pide('skin'); if (yo) await muneco.ponSkin(s.skin, s.fina); } catch { /* se queda con la de casa */ }
  }
  function fuera() { guarda(null); yo = null; catalogo = muestra; puesto = {}; prueba = {}; muneco.ponSkin(null); pinta(); if (nombre) miraNombre(nombre); }
  /** Verse con solo el nombre: la skin es pública. Lo que ya es suyo solo se sabe entrando con la cuenta. */
  async function miraNombre(n) {
    const vez = ++busca, di = (t) => { const e = $('#miAviso'); if (e && vez === busca) e.textContent = t; };
    nombre = n; try { localStorage.setItem(NOMBRE, n); } catch { /* igual */ }
    pintaRotulo(); alEntrar(n); di('Buscando tu skin…');
    try {
      const r = await fetch(`${api}/api/skin?nick=${encodeURIComponent(n)}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error();
      const s = await r.json(); if (vez !== busca || yo) return;
      await muneco.ponSkin(s.skin, s.fina); di(s.skin ? 'Ese eres tú. Elige un cosmético para probártelo.' : 'Ese nombre no tiene skin de Minecraft: te prestamos una. Elige un cosmético para probártelo.');
    } catch { di('Ahora no se puede traer tu skin, pero puedes probarte todo con tu nombre.'); }
  }

  // --- Dibujar
  function pintaRotulo() {
    const v = (h) => de(lleva(h))?.valor, quien = yo?.nick ?? (nombre || 'TuNick'), color = v('COLOR') ?? '#f2eee6';
    $('#rotulo').innerHTML = `${v('TITULO') ? `<small>[${esc(v('TITULO'))}]</small> ` : ''}<b style="color:${/^#[0-9a-f]{6}$/i.test(color) ? color : '#f2eee6'}">${v('PREFIJO') ? esc(v('PREFIJO')) + ' ' : ''}${esc(quien)}${v('SUFIJO') ? ' ' + esc(v('SUFIJO')) : ''}</b>`;
    muneco.ponEstela(v('PARTICULAS') ?? null); muneco.mascota = v('MASCOTA') ?? null;
  }
  function pintaCuenta() {
    const e = $('#cuenta');
    if (yo) {
      const mios = catalogo.filter((c) => c.mio).length;
      e.innerHTML = `<h3>${esc(yo.nick)}</h3>${yo.rango ? `<p class="surango" style="--color:${/^#[0-9a-f]{6}$/i.test(yo.rango.color) ? yo.rango.color : '#f0a830'}">${esc(yo.rango.nombre)}</p>` : ''}
        <dl><div><dt>Cosméticos</dt><dd>${mios} de ${catalogo.length}</dd></div><div><dt>Coronas</dt><dd>${Number(yo.coronas).toLocaleString('es-ES')}</dd></div><div><dt>Ahora mismo</dt><dd>${yo.conectado ? 'En el servidor' : 'Fuera del servidor'}</dd></div></dl>
        <p class="pequeno">Lo que te pones aquí lo llevas en el juego. Lo que aún no es tuyo te lo puedes probar, y se consigue dentro del servidor.</p><button class="boton linea" type="button" id="sale">Salir de mi cuenta</button>`;
      $('#sale').onclick = async () => { try { await pide('salir', {}); } catch { /* se sale igualmente */ } fuera(); };
      return;
    }
    if ($('#acceso') && api && abierto !== false) return;
    const mirate = `<form class="mirate" id="mirate"><h3>Mírate con tu nombre</h3><div class="campo"><label for="miNombre">Tu nombre en Minecraft</label><input id="miNombre" maxlength="16" pattern="[A-Za-z0-9_]{1,16}" title="Letras, números y _" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc($('#miNombre')?.value ?? nombre)}" required></div><button class="boton">Ver mi personaje</button><p class="pequeno" id="miAviso" role="status">${esc($('#miAviso')?.textContent ?? '')}</p></form>`;
    const oye = () => { $('#mirate').onsubmit = (ev) => { ev.preventDefault(); miraNombre($('#miNombre').value.trim()); }; };
    if (!api || abierto === false) {
      e.innerHTML = `${mirate}<p>Para ponértelos de verdad en el juego hay que entrar con la cuenta, y ahora el servidor está apagado.</p>${discord ? `<a class="boton linea" target="_blank" rel="noopener" href="${esc(discord)}">Avisos en Discord</a>` : ''}`; oye();
      return;
    }
    e.innerHTML = `${mirate}<h3>Póntelos en el juego</h3><form id="acceso">
      <div class="campo"><label for="aNick">Nombre en Minecraft</label><input id="aNick" name="username" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
      <div class="campo"><label for="aClave">Contraseña del servidor</label><input id="aClave" name="password" type="password" maxlength="64" autocomplete="current-password" required></div>
      <details class="codigo2"><summary>Uso código de verificación</summary><div class="campo"><label for="aCodigo">Código de 6 cifras</label><input id="aCodigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div></details>
      <p class="error" role="alert"></p><button class="boton">Entrar</button></form>
      <p class="pequeno">Es la misma que escribes al entrar al servidor, no la de Microsoft. La comprueba el servidor y la web no la guarda.</p>`;
    oye();
    $('#acceso').onsubmit = async (ev) => {
      ev.preventDefault(); const er = $('.error', e), b = $('.boton', e); er.textContent = ''; b.disabled = true; b.textContent = 'Comprobando…';
      try {
        const a = await pide('entrar', { nick: $('#aNick').value.trim(), clave: $('#aClave').value, codigo: $('#aCodigo').value.trim() });
        guarda(a.sesion); await dentro(a);
      } catch (x) { er.textContent = x.message; b.disabled = false; b.textContent = 'Entrar'; $('#aClave').value = ''; $('#aClave').focus(); }
    };
  }
  function estadoDe(c) {
    if (yo ? c.mio : c.gratis) return lleva(c.hueco) === c.id && !(c.hueco in prueba) ? 'Puesto' : yo ? 'Tuyo' : 'Gratis';
    // De dónde sale lo que no tiene precio solo lo sabe la muestra: el juego no lo cuenta.
    return c.coronas ? `${c.coronas} coronas` : suya(c)?.origen ?? 'Se consigue en el juego';
  }
  function icono(c) {
    if (c.hueco === 'COLOR') return `<i class="muestra" style="background:${/^#[0-9a-f]{6}$/i.test(c.valor) ? c.valor : '#fff'}"></i>`;
    if (EFECTO.includes(c.hueco)) return `<img src="${dibujo(c.valor)}" alt="" width="32" height="32">`;
    return c.hueco === 'TITULO' ? '<i class="signo">[ ]</i>' : `<i class="signo">${esc(c.valor)}</i>`;
  }
  function pintaArmario() {
    $('#huecos').innerHTML = Object.entries(HUECOS).map(([k, n]) => `<button type="button" role="tab" data-hueco="${k}" aria-selected="${k === hueco}" tabindex="${k === hueco ? 0 : -1}">${n}</button>`).join('');
    const orden = (c) => (yo ? c.mio : c.gratis) ? 0 : 1;
    $('#perchas').innerHTML = catalogo.filter((c) => c.hueco === hueco).sort((a, b) => orden(a) - orden(b)).map((c) => `<button type="button" class="percha${orden(c) ? ' ajeno' : ''}" data-cosmetico="${esc(c.id)}" aria-pressed="${lleva(hueco) === c.id}">${icono(c)}<span><b>${esc(corto(c))}</b><small>${estadoDe(c)}${suya(c)?.efecto ? `<br>${esc(suya(c).efecto)}` : ''}${c.plano ? `<br>${PLANO[c.plano] ?? ''}` : ''}</small></span></button>`).join('');
    const c = de(lleva(hueco)), n = $('#notaVestidor');
    n.textContent = !c ? 'Pulsa uno para verlo en el personaje.' : !yo ? `Probando «${corto(c)}». Entra con tu cuenta para llevarlo en el juego.` : c.mio && !(hueco in prueba) ? `Llevas «${corto(c)}». Púlsalo otra vez para quitártelo.` : `Probando «${corto(c)}». Todavía no es tuyo, así que en el juego no cambia nada.`;
  }
  function pinta() { pintaCuenta(); pintaRotulo(); pintaArmario(); }

  // --- Tocar
  $('#huecos').onclick = (e) => { const b = e.target.closest('[data-hueco]'); if (b) { hueco = b.dataset.hueco; pintaArmario(); } };
  $('#huecos').onkeydown = (e) => {
    const k = Object.keys(HUECOS), s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!s) return;
    e.preventDefault(); hueco = k[(k.indexOf(hueco) + s + k.length) % k.length]; pintaArmario(); $(`[data-hueco="${hueco}"]`).focus();
  };
  $('#perchas').onclick = async (e) => {
    const b = e.target.closest('[data-cosmetico]'); if (!b || ocupado) return;
    const c = de(b.dataset.cosmetico), h = c.hueco, quitar = lleva(h) === c.id, foco = () => $(`[data-cosmetico="${c.id}"]`)?.focus();
    if (!quitar && EFECTO.includes(h) && h !== 'PARTICULAS' && h !== 'MASCOTA') muneco.estalla(c.valor);
    if (!yo || !c.mio) { if (quitar) delete prueba[h]; else prueba[h] = c.id; pintaRotulo(); pintaArmario(); foco(); return; }
    ocupado = true; const antes = { ...prueba }; prueba[h] = quitar ? null : c.id; pintaRotulo(); b.setAttribute('aria-pressed', !quitar);
    try { const otras = { ...prueba }; delete otras[h]; recibe(await pide('armario', quitar ? { quitar: h } : { poner: c.id })); prueba = otras; toast(quitar ? 'Quitado en el juego' : 'Puesto en el juego'); }
    catch (x) { if (yo) prueba = antes; toast(x.message); }
    ocupado = false; pinta(); if (h === hueco) foco();
  };

  pinta();
  if (sesion && api) pide('armario').then(dentro).catch((x) => { if (x.status === 401) toast(x.message); });
  if (nombre && !sesion) miraNombre(nombre);
  /** La portada avisa de si el servidor está escuchando. */
  return (si) => { if (si !== abierto && !yo) { abierto = si; pintaCuenta(); } };
}
