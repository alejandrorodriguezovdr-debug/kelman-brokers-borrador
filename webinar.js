/* ==========================================================================
   KELMAN BROKERS · webinar.js
   Única fuente de la fecha del webinar (config.json → webinar). La usan el compilador (fecha de respaldo en el HTML)
   y el navegador (la recalcula al abrir la página). La sesión se repite cada `cada_dias` desde `primera_sesion`;
   se muestra la siguiente que todavía no termina. Pasado el martes, la página ya enseña el martes siguiente sin recompilar.
   `saltar` = fechas sin sesión (vacaciones): se brinca a la siguiente.
   ========================================================================== */
(function (g) {
  'use strict';

  // Diferencia (ms) entre la hora de pared en `tz` y UTC en el instante t.
  function offset(t, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = {};
    f.formatToParts(new Date(t)).forEach((x) => { p[x.type] = x.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
  }
  // Fecha y hora de pared en `tz` → instante UTC (ms).
  function enZona(fecha, hora, tz) {
    const [y, m, d] = fecha.split('-').map(Number);
    const [hh, mm] = hora.split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, hh, mm || 0);
    let t = guess - offset(guess, tz);
    t = guess - offset(t, tz);
    return t;
  }
  const isoDia = (t, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));

  // Próxima sesión que no ha terminado. Devuelve { inicio, fin, dia } (ms y AAAA-MM-DD en la zona del webinar).
  function proxima(W, ahora) {
    const tz = W.zona || 'America/Mexico_City';
    const paso = Math.max(1, Number(W.cada_dias) || 7);
    const dur = (Number(W.duracion_min) || 60) * 60000;
    const saltar = new Set(W.saltar || []);
    const [y, m, d] = W.primera_sesion.split('-').map(Number);
    const base = Date.UTC(y, m - 1, d);
    const now = ahora === undefined ? Date.now() : ahora;
    for (let k = 0; k < 600; k++) {
      const dia = new Date(base + k * paso * 86400000).toISOString().slice(0, 10);
      if (saltar.has(dia)) continue;
      const inicio = enZona(dia, W.hora, tz);
      if (inicio + dur > now) return { inicio, fin: inicio + dur, dia: isoDia(inicio, tz) };
    }
    return null;
  }

  // «Martes 12 de enero de 2027» · «7:00 p. m.» · «12 ENE 2027»
  function textos(s, W, tzLocal) {
    const tz = W.zona || 'America/Mexico_City';
    const d = new Date(s.inicio);
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    const fecha = cap(new Intl.DateTimeFormat('es-MX', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d).replace(',', ''));
    const hora = new Intl.DateTimeFormat('es-MX', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(d).replace(/\s?a\.?\s?m\.?/i, ' a. m.').replace(/\s?p\.?\s?m\.?/i, ' p. m.');
    const corta = new Intl.DateTimeFormat('es-MX', { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric' }).format(d).replace(/\./g, '').replace(/ de /g, ' ').toUpperCase();
    let local = '';
    if (tzLocal && tzLocal !== tz && offset(s.inicio, tzLocal) !== offset(s.inicio, tz)) {
      local = new Intl.DateTimeFormat('es-MX', { timeZone: tzLocal, hour: 'numeric', minute: '2-digit', hour12: true }).format(d).replace(/\s?a\.?\s?m\.?/i, ' a. m.').replace(/\s?p\.?\s?m\.?/i, ' p. m.');
    }
    return { fecha, hora, corta, zona: W.zona_etiqueta || tz, local };
  }

  const api = { proxima, textos, enZona, offset };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.KelmanWebinar = api;
})(typeof window !== 'undefined' ? window : globalThis);
