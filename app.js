/* ==========================================================================
   KELMAN BROKERS · app.js  v4 (vanilla, sin dependencias; mismo patrón que la landing de Silvestre)
   Fecha del webinar (siguiente sesión, desde webinar.js) · atribución (UTM) · píxel · CTA fijo · video ·
   formulario → n8n → página de gracias · gracias: agregar al calendario.
   ========================================================================== */
(() => {
  'use strict';

  const cfg = JSON.parse(document.getElementById('k-config').textContent);
  const N8N = Object.assign({ webhook: '', sendAs: 'json' }, cfg.n8n, window.KELMAN_N8N || {});
  const T = cfg.t;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const page = document.body.dataset.page;
  const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim());
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* noop */ } } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
  const tzLocal = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  const fill = (s, o) => String(s).replace(/\{\{(\w+)\}\}/g, (m, k) => (o[k] === undefined ? m : o[k]));

  /* ---------- Fecha del webinar: la siguiente sesión que no ha terminado ---------- */
  const W = cfg.webinar;
  const KW = window.KelmanWebinar;
  let sesion = null;
  let txt = null;
  function pintarSesion(s) {
    if (!s || !KW) return;
    sesion = s;
    txt = KW.textos(s, W, tzLocal);
    const tu = txt.local ? fill(T.tu_hora, { hora: txt.local }) : '';
    const iso = new Date(s.inicio).toISOString();
    $$('[data-sesion]').forEach((el) => {
      const k = el.dataset.sesion;
      if (k === 'corta') { el.textContent = txt.corta; el.setAttribute('datetime', iso); }
      else if (k === 'fecha') el.textContent = txt.fecha;
      else if (k === 'hora') el.textContent = txt.hora;
      else if (k === 'zona') el.textContent = txt.zona;
      else if (k === 'local') el.textContent = tu;
    });
  }
  if (KW) {
    // En gracias se muestra la sesión a la que se registró (si sigue vigente); si no, la siguiente.
    let guardada = null;
    try { guardada = JSON.parse(store.get('k_sesion') || 'null'); } catch (e) { guardada = null; }
    const vigente = guardada && guardada.fin > Date.now() ? guardada : null;
    pintarSesion(page === 'gracias' && vigente ? vigente : KW.proxima(W));
  }

  /* ---------- Cuenta regresiva a la sesión (junto al formulario) ---------- */
  const cuenta = document.getElementById('cuenta');
  if (cuenta && sesion && T.cuenta) {
    const C = T.cuenta;
    const pinta = () => {
      const ms = sesion.inicio - Date.now();
      if (Date.now() >= sesion.inicio && Date.now() < sesion.fin) { cuenta.textContent = C.en_vivo; cuenta.hidden = false; return; }
      if (ms <= 0) { cuenta.hidden = true; return; }
      const dd = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60;
      cuenta.innerHTML = '<span>' + C.titulo + '</span>' + (dd ? '<span><b>' + dd + '</b>' + C.dias + '</span>' : '') + '<span><b>' + hh + '</b>' + C.horas + '</span>' + '<span><b>' + mm + '</b>' + C.min + '</span>';
      cuenta.hidden = false;
    };
    pinta();
    setInterval(pinta, 30000);
  }

  /* ---------- Atribución (UTM, click ids): se guarda 90 días ---------- */
  const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
  const readCookie = (n) => { const m = document.cookie.match(new RegExp('(?:^|; )' + n.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
  const attr = (() => {
    let saved = {};
    try { saved = JSON.parse(readCookie('k_attr') || store.get('k_attr') || '{}'); } catch (e) { saved = {}; }
    const q = new URLSearchParams(location.search);
    let changed = false;
    ATTR_KEYS.forEach((k) => { if (q.get(k)) { saved[k] = q.get(k).slice(0, 200); changed = true; } });
    if (changed) {
      const s = JSON.stringify(saved);
      store.set('k_attr', s);
      document.cookie = 'k_attr=' + encodeURIComponent(s) + ';max-age=7776000;path=/;SameSite=Lax';
    }
    return saved;
  })();
  const fbp = () => readCookie('_fbp');
  const fbc = () => readCookie('_fbc') || (attr.fbclid ? `fb.1.${Date.now()}.${attr.fbclid}` : '');

  /* ---------- Píxel de Meta: PageView al cargar; Lead solo tras un registro exitoso. Nunca en localhost ---------- */
  const trk = cfg.tracking || {};
  if (trk.meta_pixel_id && !local) {
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', trk.meta_pixel_id);
    window.fbq('track', 'PageView');
  }
  const track = (name, data, eventId) => { if (window.fbq) window.fbq('track', name, data || {}, eventId ? { eventID: eventId } : undefined); };

  /* ---------- Aparición suave al hacer scroll ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv]').forEach((el) => io.observe(el));
  } else $$('[data-rv]').forEach((el) => el.classList.add('is-in'));

  if (page === 'gracias') { initGracias(); return; }

  /* ---------- Video de invitación: se carga solo al dar clic, con controles y sin sonido de arranque ---------- */
  const play = $('.vsl__play');
  if (play) play.addEventListener('click', () => {
    const url = play.dataset.video;
    const box = play.parentElement;
    let el;
    const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (yt || vm) {
      el = document.createElement('iframe');
      el.src = yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0&cc_load_policy=1` : `https://player.vimeo.com/video/${vm[1]}?autoplay=1&texttrack=es`;
      el.allow = 'autoplay; fullscreen; picture-in-picture';
      el.title = T.hero.vsl_caption;
    } else {
      el = document.createElement('video');
      el.src = url; el.controls = true; el.playsInline = true; el.autoplay = true;
    }
    box.innerHTML = '';
    box.appendChild(el);
  });

  /* ---------- CTA fijo en celular: aparece al pasar el hero y se oculta al entrar al formulario ---------- */
  const sticky = $('#sticky');
  const formSec = $('#registro');
  if (sticky && 'IntersectionObserver' in window) {
    let pasoHero = false, enForm = false;
    const pintar = () => { const on = pasoHero && !enForm; sticky.classList.toggle('is-on', on); sticky.setAttribute('aria-hidden', on ? 'false' : 'true'); sticky.querySelector('a').tabIndex = on ? 0 : -1; };
    new IntersectionObserver((en) => { pasoHero = !en[0].isIntersecting; pintar(); }).observe($('.hero__cta'));
    new IntersectionObserver((en) => { enForm = en[0].isIntersecting; pintar(); }, { rootMargin: '0px 0px 15% 0px' }).observe(formSec);
  }

  /* ---------- Formulario ---------- */
  const form = $('#form');
  const F = T.form;
  const fld = (n) => form.elements[n];
  const errBox = $('.form__err', form);
  const shownAt = Date.now();
  let iti = null;
  let itiLoading = null;
  const state = { lead_id: store.get('k_lead_id') || uuid(), event_id: uuid() };
  store.set('k_lead_id', state.lead_id);

  function setErr(name, id, msg) {
    const p = $('#' + id);
    if (p) p.textContent = msg || '';
    const el = fld(name);
    if (el && el.setAttribute) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  // Teléfono con lada: intl-tel-input en diferido (mismo componente que Silvestre)
  function loadPhone() {
    if (itiLoading) return itiLoading;
    const dir = new URL(cfg.base + 'assets/vendor/itl/', document.baseURI).href;
    itiLoading = new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = dir + 'intlTelInput.min.css';
      document.head.appendChild(link);
      const s = document.createElement('script');
      s.src = dir + 'intlTelInput.min.js';
      s.onload = async () => {
        try {
          const tr = await import(dir + 'es.js').then((m) => m.default).catch(() => undefined);
          iti = window.intlTelInput(fld('telefono'), {
            initialCountry: 'mx',
            countryOrder: ['mx', 'us', 'ca', 'es', 'co', 'ar', 'cl', 'pe'],
            separateDialCode: true,
            strictMode: true,
            countryNameLocale: 'es',
            uiTranslations: tr,
            loadUtils: () => import(dir + 'utils.js')
          });
        } catch (e) { iti = null; }
        resolve();
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return itiLoading;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { loadPhone(); o.disconnect(); } }, { rootMargin: '900px 0px' }).observe(formSec);
  } else loadPhone();

  function phoneInfo() {
    const raw = fld('telefono').value.trim();
    if (iti) {
      const d = iti.getSelectedCountry() || {};
      const v = iti.isValidNumber();
      const digits = raw.replace(/\D/g, '');
      return { e164: iti.getNumber() || '', pais: (d.iso2 || 'mx').toUpperCase(), lada: '+' + (d.dialCode || '52'), valid: v === null ? digits.length >= 7 : !!v };
    }
    const digits = raw.replace(/\D/g, '');
    const conLada = raw.startsWith('+');
    const e164 = conLada ? '+' + digits : (digits.length === 10 ? '+52' + digits : '');
    return { e164, pais: conLada ? '' : 'MX', lada: conLada ? '' : '+52', valid: !!e164 && digits.length >= 10 && digits.length <= 15 };
  }

  const reMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function validar() {
    let ok = true;
    const nombre = fld('nombre').value.trim().replace(/\s+/g, ' ');
    if (nombre.length < 3 || !/\s/.test(nombre)) { setErr('nombre', 'e-nombre', F.errores.nombre); ok = false; } else setErr('nombre', 'e-nombre', '');
    const ph = phoneInfo();
    if (!ph.valid) { setErr('telefono', 'e-telefono', F.errores.telefono); ok = false; } else setErr('telefono', 'e-telefono', '');
    if (!reMail.test(fld('correo').value.trim())) { setErr('correo', 'e-correo', F.errores.correo); ok = false; } else setErr('correo', 'e-correo', '');
    if (!fld('perfil').value) { setErr('perfil', 'e-perfil', F.errores.perfil); ok = false; } else setErr('perfil', 'e-perfil', '');
    if (!fld('consentimiento').checked) { setErr('consentimiento', 'e-consent', F.errores.consentimiento); ok = false; } else setErr('consentimiento', 'e-consent', '');
    if (!ok) { const first = form.querySelector('[aria-invalid=true]'); if (first) first.focus(); }
    return ok;
  }
  ['nombre', 'correo', 'perfil'].forEach((n) => fld(n).addEventListener('change', () => { if (fld(n).getAttribute('aria-invalid') === 'true') validar(); }));

  function payload() {
    const ph = phoneInfo();
    const s = sesion || (KW ? KW.proxima(W) : null);
    const tx = s && KW ? KW.textos(s, W) : {};
    return {
      origen: 'landing-brokers-webinar',
      nombre: fld('nombre').value.trim().replace(/\s+/g, ' '),
      telefono: ph.e164,
      pais: ph.pais,
      correo: fld('correo').value.trim().toLowerCase(),
      perfil: fld('perfil').value,
      // Todo registro de esta landing entra como broker (campo oculto, ya marcado; config.json → contacto.tipo)
      tipo_contacto: (fld('tipo_contacto') && fld('tipo_contacto').value) || 'Broker',
      es_broker: true,
      consentimiento: true,
      consentimiento_texto: `${F.consentimiento_antes} ${F.consentimiento_link} ${F.consentimiento_despues}`,
      sesion_inicio_utc: s ? new Date(s.inicio).toISOString() : '',
      sesion_fin_utc: s ? new Date(s.fin).toISOString() : '',
      sesion_dia: s ? s.dia : '',
      sesion_texto: s ? `${tx.fecha} · ${tx.hora} (${tx.zona})` : '',
      sesion_zona: W.zona,
      lead_timezone: tzLocal,
      page_url: location.href.split('#')[0],
      referrer: document.referrer || '',
      utm_source: attr.utm_source || '',
      utm_medium: attr.utm_medium || '',
      utm_campaign: attr.utm_campaign || '',
      utm_content: attr.utm_content || '',
      utm_term: attr.utm_term || '',
      fbclid: attr.fbclid || '',
      gclid: attr.gclid || '',
      fbc: fbc(),
      fbp: fbp(),
      user_agent: navigator.userAgent,
      lead_id: state.lead_id,
      event_id: state.event_id,
      timestamp: new Date().toISOString()
    };
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function enviar(body) {
    if (!isUrl(N8N.webhook)) throw new Error('webhook no configurado');
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch(N8N.webhook, { method: 'POST', headers: { 'Content-Type': N8N.sendAs === 'text' ? 'text/plain;charset=UTF-8' : 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error('http ' + res.status);
        return await res.json().catch(() => ({ ok: true }));
      } catch (e) { last = e; if (i < 2) await sleep(700 * (i + 1) * (i + 1)); }
    }
    throw last;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    if (!validar()) return;
    const btn = $('#btn-submit');
    const label = btn.textContent;
    // antispam: campo oculto lleno o envío demasiado rápido → se responde como si nada (sin enviar ni contar Lead)
    if (!cfg.borrador && (fld('company_website').value || (Date.now() - shownAt) / 1000 < (cfg.form.minFill || 3))) { location.href = cfg.base + 'gracias/'; return; }
    // Borrador (vista previa): nunca se envía nada; se avisa y se ofrece ver la página de confirmación.
    if (cfg.borrador) {
      errBox.textContent = T.borrador.form + ' ';
      const a = document.createElement('a');
      a.href = cfg.base + 'gracias/'; a.textContent = T.borrador.ver_gracias;
      errBox.appendChild(a);
      errBox.hidden = false;
      return;
    }
    btn.disabled = true; btn.textContent = F.enviando;
    const body = payload();
    try {
      await enviar(body);
      if (sesion) store.set('k_sesion', JSON.stringify(sesion));
      track('Lead', { content_name: 'Webinar brokers', sesion: body.sesion_dia }, state.event_id);
      // pequeño margen para que el píxel salga antes de cambiar de página
      setTimeout(() => { location.href = cfg.base + 'gracias/'; }, window.fbq ? 400 : 0);
    } catch (err) {
      errBox.textContent = F.errores.envio;
      errBox.hidden = false;
      btn.disabled = false; btn.textContent = label;
    }
  });

  /* ---------- Página de gracias: agregar al calendario ---------- */
  function initGracias() {
    if (!sesion) return;
    const G = T.gracias;
    const fmt = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const detalle = G.evento_detalle + (W.plataforma ? ` Plataforma: ${W.plataforma}.` : '');
    const g = $('#cal-google');
    if (g) g.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(G.evento_titulo) + '&dates=' + fmt(sesion.inicio) + '/' + fmt(sesion.fin) + '&details=' + encodeURIComponent(detalle);
    const ics = $('#cal-ics');
    if (ics) {
      const esc = (s) => String(s).replace(/[\\;,]/g, (m) => '\\' + m);
      const txtIcs = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kelman//Webinar brokers//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
        'UID:' + sesion.dia + '-webinar-brokers@kelman', 'DTSTAMP:' + fmt(Date.now()), 'DTSTART:' + fmt(sesion.inicio), 'DTEND:' + fmt(sesion.fin),
        'SUMMARY:' + esc(G.evento_titulo), 'DESCRIPTION:' + esc(detalle),
        'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(G.evento_titulo), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      ics.href = URL.createObjectURL(new Blob([txtIcs], { type: 'text/calendar;charset=utf-8' }));
    }
  }
})();
