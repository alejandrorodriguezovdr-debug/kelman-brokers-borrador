/* ==========================================================================
   KELMAN BROKERS · motion.js · v4 — movimiento (GSAP 3.13 + ScrollTrigger + SplitText + Lenis, el mismo motor de Silvestre)
   Apertura con la «E» naranja del logo · fotos del hero con movimiento lento · encabezado que se esconde al bajar
   títulos por línea · contadores · fotos con revelado y parallax · ventajas en cascada · agenda que se llena · formulario.
   Regla: si GSAP no carga o hay «reducir movimiento», TODO queda visible y usable (html.no-motion).
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const d = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const G = window.gsap;
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* noop */ } } };
  const hdr = $('#header');
  const hero = $('#inicio');

  /* ---------- Encabezado: sólido al dejar el hero (tema oscuro) y se esconde al bajar ---------- */
  if (hdr) {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      hdr.classList.toggle('is-solid', y > 40);
      hdr.classList.toggle('is-hidden', y > last && y > innerHeight * .9);
      last = y;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Sin GSAP o con «reducir movimiento»: todo estático ---------- */
  if (!G || reduce) {
    d.classList.remove('intro');
    d.classList.add('no-motion');
    return;
  }

  G.registerPlugin(window.ScrollTrigger, window.SplitText);
  const ST = window.ScrollTrigger;
  d.classList.add('motion');

  /* ---------- Scroll suave (solo con mouse) ---------- */
  let lenis = null;
  if (window.Lenis && !touch) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
    // los enlaces internos (#registro, #portafolio…) también se deslizan
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: el.id === 'inicio' ? 0 : -8, duration: 1.5 });
    });
  }

  const run = async () => {
    try { await document.fonts.ready; } catch (e) { /* noop */ }

    /* ---- Títulos: revelado por línea ---- */
    const splits = new Map();
    $$('.js-lines').forEach((el) => {
      splits.set(el, window.SplitText.create(el, { type: 'lines', linesClass: 'line', mask: 'lines', autoSplit: true,
        onSplit: (self) => { G.set(self.lines, { yPercent: el.dataset.shown ? 0 : 108 }); } }));
    });
    const showLines = (el, vars) => { el.dataset.shown = '1'; return G.to(splits.get(el).lines, Object.assign({ yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .1 }, vars)); };

    /* ---- Hero: fotos que se alternan con movimiento lento (Ken Burns) ---- */
    const slides = $$('.hero__slide');
    const imgs = slides.map((s) => $('img', s));
    imgs.forEach((im) => G.set(im, { scale: 1.14 }));
    let actual = 0;
    const kb = (i) => G.fromTo(imgs[i], { scale: 1.14, xPercent: i % 2 ? -1.5 : 1.5 }, { scale: 1, xPercent: 0, duration: 9, ease: 'none' });
    kb(0);
    if (slides.length > 1) {
      setInterval(() => {
        if (document.hidden) return;
        const sig = (actual + 1) % slides.length;
        G.set(slides[sig], { zIndex: 2 });
        G.set(slides[actual], { zIndex: 1 });
        G.fromTo(slides[sig], { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.8, ease: 'power2.inOut', onComplete: () => G.set(slides.filter((s, k) => k !== sig), { autoAlpha: 0 }) });
        kb(sig);
        actual = sig;
      }, 7000);
    }

    /* ---- Apertura: la «E» naranja se dibuja y la foto se abre desde el centro ---- */
    const first = !store.get('k_intro');
    store.set('k_intro', '1');
    const card = $('#hero-card');
    const h1 = $('#h1');
    const cardEls = $$('.hero__el', card);
    G.set(card, { autoAlpha: 0, y: 40 });
    G.set(cardEls, { autoAlpha: 0, y: 18 });
    G.set([hdr, '#hero-cue'], { autoAlpha: 0 });
    d.classList.remove('intro');
    const media = $('#hero-media');
    const bars = $$('#hero-e i');
    const tl = G.timeline({ defaults: { ease: 'expo.inOut' } });
    if (first) {
      G.set('#hero-e', { display: 'grid' });
      // la foto se abre desde donde está la «E» (centro de la pantalla), aunque la foto sea más baja o más alta que la pantalla
      const mr = media.getBoundingClientRect(), er = $('#hero-e').getBoundingClientRect();
      const cy = Math.max(0, Math.min(100, ((er.top + er.height / 2) - mr.top) / mr.height * 100)).toFixed(2);
      const cerrada = `inset(${cy}% 50% ${(100 - cy).toFixed(2)}% 50%)`;
      G.set(media, { clipPath: cerrada });
      G.set('.hero__shade', { opacity: 0 });
      tl.fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: .9, stagger: .12, ease: 'expo.out' })
        .to(bars, { scaleX: 0, transformOrigin: 'right', duration: .6, stagger: .08, ease: 'expo.in' }, '+=.25')
        // fromTo y no to: el navegador abrevia el inset() y con to() un lado se abre de golpe
        .fromTo(media, { clipPath: cerrada }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, immediateRender: false }, '-=.35')
        .to('.hero__shade', { opacity: 1, duration: 1.2, ease: 'power2.out' }, '-=1');
    } else {
      tl.fromTo(media, { clipPath: 'inset(8% 8% 8% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2 });
    }
    tl.to(card, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out' }, '-=.7')
      .add(() => showLines(h1), '<.15')
      .to(cardEls, { autoAlpha: 1, y: 0, duration: 1, stagger: .09, ease: 'power3.out' }, '<.2')
      .to([hdr, '#hero-cue'], { autoAlpha: 1, duration: .8, ease: 'power2.out' }, '<');
    const skip = () => { if (tl.progress() < 1) tl.progress(1); };
    // red de seguridad: pestaña en segundo plano o equipo lento → se muestra todo
    setTimeout(skip, first ? 5000 : 3000);
    addEventListener('wheel', skip, { once: true, passive: true });
    addEventListener('touchstart', skip, { once: true, passive: true });
    addEventListener('keydown', skip, { once: true });

    // el hero se aleja un poco al bajar
    G.to('.hero__media', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

    /* ---- Revelados genéricos ---- */
    $$('.js-lines').forEach((el) => { if (el !== h1) ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => showLines(el) }); });
    $$('.js-fade').forEach((el) => G.from(el, { autoAlpha: 0, y: 30, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));

    /* ---- Contadores (15 · 13 · +250 mil): conservan el texto de antes y después del número ---- */
    $$('[data-count-text]').forEach((el) => {
      const t = el.textContent.trim();
      const m = t.match(/^(\D*)([\d.,]+)(.*)$/);
      if (!m) return;
      const fin = parseInt(m[2].replace(/[.,]/g, ''), 10);
      const o = { v: 0 };
      el.textContent = m[1] + '0' + m[3];
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => G.to(o, { v: fin, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = m[1] + Math.round(o.v).toLocaleString('es-MX') + m[3]; } }) });
    });

    /* ---- Portafolio: la foto se abre de abajo hacia arriba y luego se mueve con el scroll ---- */
    $$('.proy').forEach((p) => {
      const box = $('.proy__media', p), pic = $('.pic', box), txt = $('.proy__txt', p);
      G.fromTo(box, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: p, start: 'top 80%', once: true } });
      G.fromTo(pic, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
      G.from(txt.children, { autoAlpha: 0, y: 28, duration: 1.1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 70%', once: true } });
    });

    /* ---- Ventajas en cascada: el filete naranja se dibuja ---- */
    const vent = $$('.ventaja');
    if (vent.length) {
      G.set(vent, { autoAlpha: 0, y: 36 });
      ST.create({ trigger: '#ventajas', start: 'top 82%', once: true, onEnter: () => {
        G.to(vent, { autoAlpha: 1, y: 0, duration: 1.1, stagger: .12, ease: 'power3.out' });
        vent.forEach((v, i) => G.fromTo(v, { '--x': 0 }, { '--x': 1, duration: 1, delay: .2 + i * .12 }));
      } });
      // el filete (::after) crece con una variable CSS
      const css = document.createElement('style');
      css.textContent = '.motion .ventaja::after{transform:scaleX(var(--x,1))}';
      document.head.appendChild(css);
    }

    /* ---- Agenda: la línea se llena con el scroll y cada punto se enciende ---- */
    const fill = $('#agenda-fill');
    if (fill) {
      G.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#agenda-list', start: 'top 70%', end: 'bottom 55%', scrub: .6 } });
      $$('.agenda__i').forEach((li) => {
        ST.create({ trigger: li, start: 'top 62%', onToggle: (s) => li.classList.toggle('is-on', s.isActive || s.progress === 1), end: 'max' });
        G.from(li, { autoAlpha: 0, x: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 88%', once: true } });
      });
    }

    /* ---- Evidencia: las fotos se acercan al entrar ---- */
    $$('.obra').forEach((o) => {
      const img = $('img', o);
      if (img) G.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: o, start: 'top 85%', once: true } });
      G.from(o, { autoAlpha: 0, y: 50, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: o, start: 'top 90%', once: true } });
    });

    /* ---- Formulario ---- */
    G.from('#form', { y: 70, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#registro', start: 'top 75%', once: true } });

    addEventListener('load', () => ST.refresh());
  };
  run();
})();
