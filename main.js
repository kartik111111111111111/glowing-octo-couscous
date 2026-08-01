/* ============================================================
   SITE MANGO — main.js
   Vanilla JS: native scroll + scroll-linked effects, cursor,
   orbital gallery, magnetic/tilt physics, reveals,
   Google Sheets form.
   ============================================================ */
(() => {
  'use strict';

  const DEG = Math.PI / 180;
  const TILT = 25; // orbit tilt in degrees
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  /* ---------------- utilities ---------------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const onScroll = () => window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;

  /* ============================================================
     SCROLL STATE  (native — reliable everywhere)
     Smooth-feeling motion is achieved with scroll-linked
     effects and CSS `scroll-behavior`, not a fragile fixed layer.
     ============================================================ */
  let scrollY = onScroll();
  let lastScrollY = scrollY;
  let scrollDelta = 0;

  window.addEventListener('scroll', () => {
    scrollY = onScroll();
    scrollDelta = scrollY - lastScrollY;
    lastScrollY = scrollY;
  }, { passive: true });

  /* ============================================================
     CURSOR  — dot + ring + morphing label
     ============================================================ */
  const cursorEl = $('#cursor');
  const cursorDot = $('.cursor-dot', cursorEl);
  const cursorRing = $('.cursor-ring', cursorEl);
  const cursorLabel = $('#cursorLabel');
  const WORDLIST = ['BUILD','EXPLORE','SCROLL','VIEW','CREATE','OPEN','HELLO','DESIGN','MOVE','CLICK'];
  const CONTEXT = { label: null, hover: false };

  let mx = -100, my = -100;      // exact pointer
  let rx = -100, ry = -100;      // smoothed ring
  let labelWord = 0;

  if (finePointer && !reduced) {
    document.body.classList.add('cursor-on');
    document.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

    // contextual labels
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { CONTEXT.label = t.getAttribute('data-cursor'); cursorEl.classList.add('is-label'); }
      const h = e.target.closest('a, button, .btn, .process-item, .service, [data-cursor]');
      cursorEl.classList.toggle('is-hover', !!h);
    });
    document.addEventListener('mouseout', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { CONTEXT.label = null; cursorEl.classList.remove('is-label'); }
      const h = e.target.closest('a, button, .btn, .process-item, .service, [data-cursor]');
      if (!h) cursorEl.classList.remove('is-hover');
    });

    setInterval(() => {
      if (!CONTEXT.label) { labelWord = (labelWord + 1) % WORDLIST.length; cursorLabel.textContent = WORDLIST[labelWord]; }
    }, 2600);

    (function cursorLoop() {
      if (CONTEXT.label) cursorLabel.textContent = CONTEXT.label;
      cursorDot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
      cursorRing.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(cursorLoop);
    })();
  }

  /* ============================================================
     PROGRESS + NAV SHRINK + HERO PARALLAX
     ============================================================ */
  const progressBar = $('#progress span');
  const nav = $('#nav');
  const heroTitle = $('#top .hero-title');
  const docH = () => document.documentElement.scrollHeight;

  function updateChrome() {
    const vh = window.innerHeight;
    const p = (docH() - vh) > 0 ? clamp(scrollY / (docH() - vh), 0, 1) : 0;
    progressBar.style.width = (p * 100) + '%';
    nav.classList.toggle('scrolled', scrollY > 30);
    // gentle hero parallax
    if (heroTitle && !reduced) heroTitle.style.transform = `translateY(${scrollY * 0.16}px)`;
  }

  /* ============================================================
     SPOTLIGHT  (mouse-driven lighting)
     ============================================================ */
  const spotlight = $('.bg-spotlight');
  if (finePointer) {
    document.addEventListener('mousemove', (e) => {
      spotlight.style.setProperty('--mx', e.clientX + 'px');
      spotlight.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }

  /* ============================================================
     HERO CLOCK
     ============================================================ */
  const clock = $('#heroClock');
  function tickClock() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    if (clock) clock.textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ============================================================
     TYPEWRITER  (hero — WE BUILD ____)
     ============================================================ */
  const typeEl = $('#typewriter');
  if (typeEl) {
    const words = (() => { try { return JSON.parse(typeEl.dataset.words || '[]'); } catch (e) { return []; } })();
    if (words.length) {
      let w = 0, char = 0, deleting = false;
      (function type() {
        const word = words[w];
        typeEl.textContent = word.slice(0, char);
        let delay = deleting ? 45 : 80;
        if (!deleting && char === word.length) { delay = 2000; deleting = true; }
        else if (deleting && char === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
        else char += deleting ? -1 : 1;
        setTimeout(type, delay);
      })();
    }
  }

  /* ============================================================
     ANIMATED COUNTERS  (0 → target on reveal)
     ============================================================ */
  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    const pad = parseInt(el.dataset.pad, 10) || 0;
    const dur = 1600;
    const start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart
      const val = Math.round(target * eased);
      el.textContent = String(val).padStart(pad, '0');
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = String(target).padStart(pad, '0');
    }
    requestAnimationFrame(step);
  }
  const counterObserver = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            animateCount(en.target);
            counterObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.6 })
    : null;
  $$('[data-count]').forEach((el) => { if (counterObserver) counterObserver.observe(el); else animateCount(el); });

  /* ============================================================
     REVEALS  — IntersectionObserver + scroll fallback
     ============================================================ */
  const revealEls = $$('[data-reveal]');
  const revealObserver = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const i = Array.prototype.indexOf.call(en.target.parentNode.children, en.target);
            en.target.style.transitionDelay = (clamp(i, 0, 6) * 90) + 'ms';
            en.target.classList.add('in');
            revealObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' })
    : null;

  if (revealObserver) revealEls.forEach((el) => revealObserver.observe(el));

  // Fallback: if IO is unavailable or an element slipped through, reveal
  // anything that is already at/above the fold on scroll (belt & suspenders).
  function revealFallback() {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.9) el.classList.add('in');
    });
  }
  window.addEventListener('scroll', revealFallback, { passive: true });
  window.addEventListener('load', revealFallback);

  /* ============================================================
     MAGNETIC ELEMENTS
     ============================================================ */
  $$('.btn, .to-top, .orbit-detail .close, .nav-burger').forEach((el) => {
    const strength = 0.32;
    el.addEventListener('mousemove', (e) => {
      if (!finePointer || reduced) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * strength;
      const dy = (e.clientY - (r.top + r.height / 2)) * strength;
      el.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)';
      el.style.transform = 'translate3d(0,0,0)';
      setTimeout(() => { el.style.transition = ''; }, 600);
    });
  });

  /* ============================================================
     SERVICE CARD TILT
     ============================================================ */
  $$('.service').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      if (!finePointer) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  });

  /* ============================================================
     NAVIGATION / MOBILE MENU / ANCHOR SCROLL
     ============================================================ */
  const burger = $('#navBurger');
  const menu = $('#menu');
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  });
  $$('#menu a').forEach((a, i) => {
    a.style.setProperty('--i', i);
    a.addEventListener('click', () => { menu.classList.remove('open'); burger.classList.remove('open'); });
  });

  function scrollToY(y, behavior = 'smooth') {
    try { window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : behavior }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
  }
  function goTo(selector, offset = 70) {
    const el = $(selector);
    if (!el) return;
    const y = onScroll() + el.getBoundingClientRect().top - offset;
    scrollToY(y);
  }

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      e.preventDefault();
      if (href === '#top') { scrollToY(0); return; }
      goTo(href);
    });
  });

  /* ============================================================
     PROJECT DATA
     ============================================================ */
  const MKS = ['mk1','mk2','mk3','mk4','mk5','mk6'];
  const PROJECTS = [
    { name:'Aurelius', category:'Luxury E-commerce', year:'2026',
      desc:'A premium shopping experience for handcrafted Swiss watches featuring immersive product storytelling, cinematic transitions, and an editorial checkout flow.',
      highlights:['Product configurator','Smooth image transitions','Premium storytelling','Mobile-first luxury shopping'],
      tags:['Luxury E-Commerce','GSAP'] },
    { name:'North Studio', category:'Creative Agency', year:'2026',
      desc:'A minimal portfolio built around typography, immersive scrolling, and experimental interactions that make every project presentation feel like a gallery exhibition.',
      highlights:['Scroll storytelling','Dynamic layouts','Motion design','CMS integration'],
      tags:['Creative Agency','GSAP','Motion'] },
    { name:'Helix AI', category:'AI SaaS', year:'2025',
      desc:'An AI platform dashboard focused on clarity and speed, with interactive onboarding, data visualizations, and elegant dark-mode interfaces.',
      highlights:['Dashboard UI','Charts','Authentication','SaaS Design'],
      tags:['AI SaaS','Dashboard','UI'] },
    { name:'Casa Forma', category:'Interior Design', year:'2025',
      desc:'A refined portfolio for an architecture and interior studio where photography, whitespace, and subtle animations create a calm, premium browsing experience.',
      highlights:['Editorial layouts','Before/after galleries','Project storytelling'],
      tags:['Interior Design','Editorial','Animation'] },
    { name:'Ember Coffee', category:'Café & Roastery', year:'2025',
      desc:'A modern café website blending online ordering, storytelling, and product sales with rich imagery and understated motion.',
      highlights:['Menu','Reservations','Online shop'],
      tags:['Café','E-commerce','Web'] },
    { name:'MotionLab', category:'Video Production', year:'2024',
      desc:'A cinematic portfolio emphasizing fullscreen reels, immersive transitions, and dynamic typography for a creative production studio.',
      highlights:['Video-first','Reel showcase','Motion graphics'],
      tags:['Video Production','Cinematic','Motion'] },
    { name:'Nova Finance', category:'FinTech', year:'2024',
      desc:'A financial services website designed to communicate trust through clean layouts, polished microinteractions, and secure client onboarding.',
      highlights:['Client portal','Investment dashboard','Trust-focused design'],
      tags:['FinTech','Web','Microinteractions'] },
    { name:'Atlas Build', category:'Construction', year:'2024',
      desc:'A bold industrial website showcasing completed projects, progress tracking, and interactive timelines for large-scale infrastructure work.',
      highlights:['Project gallery','Timeline','Drone imagery'],
      tags:['Construction','Timeline','Bold'] },
    { name:'Lumi Health', category:'Healthcare', year:'2023',
      desc:'A patient-focused healthcare platform with online appointments, doctor profiles, and an approachable visual language that balances professionalism and accessibility.',
      highlights:['Appointment booking','Medical records','Responsive design'],
      tags:['Healthcare','Platform','Accessible'] },
    { name:'Drift Motors', category:'Automotive', year:'2026',
      desc:'A premium electric vehicle showcase with cinematic animations, vehicle configurators, and immersive specification pages.',
      highlights:['360° vehicle views','Configurator','Performance stats'],
      tags:['Automotive','Configurator','Cinematic'] },
    { name:'Horizon Properties', category:'Real Estate', year:'2025',
      desc:'A luxury real estate platform featuring immersive property showcases, interactive maps, and high-end listing presentations.',
      highlights:['Property search','Virtual tours','Mortgage calculator'],
      tags:['Real Estate','Platform','Interactive'] },
    { name:'Bloom Events', category:'Event Management', year:'2025',
      desc:'An elegant events platform where weddings, conferences, and private celebrations are presented through immersive galleries and timeline-based planning.',
      highlights:['Event planning','Gallery','RSVP system'],
      tags:['Events','Timeline','Elegant'] }
  ].map((p, i) => ({ ...p, mk: MKS[i % MKS.length], url: p.name.toLowerCase().replace(/[^a-z0-9]+/g,'') + '.studio' }));

  /* ============================================================
     ORBITAL GALLERY
     ============================================================ */
  const stage = $('.orbit-stage');
  const tiltEl = $('.orbit-tilt');
  const track = $('#orbitTrack');
  const hint = $('#orbitHint');
  const N = PROJECTS.length;
  const STEP = 360 / N;

  const orbit = {
    angle: 0, vel: 0, auto: 3.4,
    drag: false, lastX: 0, lastT: 0, moved: 0,
    focusTarget: null, focusedIndex: -1,
    R: 0, mx: 0, my: 0
  };

  const items = PROJECTS.map((p, i) => {
    const el = document.createElement('div');
    el.className = 'orbit-item';
    el.innerHTML = `
      <div class="orbit-card">
        <div class="browser ${p.mk}">
          <div class="browser-bar">
            <div class="browser-dots"><i></i><i></i><i></i></div>
            <div class="browser-url">${p.url}</div>
            <div style="width:22px"></div>
          </div>
          <div class="browser-body">
            <div class="mini">
              <div class="mini-top"><span>${p.category}</span><span>${p.year}</span></div>
              <div class="mini-word">${p.name}</div>
              <div class="mini-bars"><i></i><i></i><i></i></div>
            </div>
            <span class="mini-num">${String(i + 1).padStart(2, '0')}</span>
          </div>
        </div>
        <div class="orbit-meta"><span>${p.category}</span><b>${p.year}</b><span>LIVE</span></div>
      </div>`;
    const card = $('.orbit-card', el);
    const browser = $('.browser', el);
    el.addEventListener('mouseenter', () => { if (finePointer) hint.textContent = 'CLICK TO FOCUS'; });
    el.addEventListener('mouseleave', () => { if (finePointer) hint.textContent = 'DRAG TO STEER · SCROLL TO SPEED'; });
    track.appendChild(el);
    return { p, el, card, browser, i, base: i * STEP };
  });

  function resizeOrbit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = Math.min(vw * 0.62, vh * 0.55, 700);
    orbit.R = Math.max(230, w);
  }
  resizeOrbit();

  /* pointer interaction */
  stage.addEventListener('pointerdown', (e) => {
    orbit.drag = true; orbit.lastX = e.clientX; orbit.lastT = performance.now(); orbit.moved = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener('pointermove', (e) => {
    if (!orbit.drag) return;
    const dx = e.clientX - orbit.lastX;
    const dt = (performance.now() - orbit.lastT) / 1000 || 0.016;
    orbit.moved += Math.abs(dx);
    orbit.angle += dx * 0.16;
    if (dt > 0) orbit.vel = clamp(dx / dt * 2.4, -26, 26);
    orbit.lastX = e.clientX; orbit.lastT = performance.now();
    orbit.focusTarget = null;
  });
  stage.addEventListener('pointerup', (e) => {
    orbit.drag = false;
    if (orbit.moved < 8) {
      const st = stage.getBoundingClientRect();
      const px = e.clientX - st.left - st.width / 2;
      const py = e.clientY - st.top - st.height / 2;
      let best = 0, bd = Infinity;
      items.forEach((it) => {
        const rad = ((orbit.angle + it.base) * DEG);
        const sx = Math.sin(rad) * orbit.R;
        const sy = -Math.sin(TILT * DEG) * (Math.cos(rad) * orbit.R);
        const d = (sx - px) ** 2 + (sy - py) ** 2;
        if (d < bd) { bd = d; best = it.i; }
      });
      focusItem(best);
    }
  });

  function focusItem(i) {
    const eff = orbit.angle + items[i].base;
    const targetEff = Math.round(eff / 360) * 360;
    orbit.focusTarget = targetEff - items[i].base;
    orbit.focusedIndex = i;
    openDetail(i);
  }

  // Scrolling feeds momentum into the orbit (as well as drag + auto drift).
  window.addEventListener('scroll', () => {
    orbit.vel = clamp(orbit.vel + clamp(scrollDelta, -6, 6) * 3, -30, 30);
  }, { passive: true });

  /* hover bend */
  stage.addEventListener('mousemove', (e) => {
    const st = stage.getBoundingClientRect();
    orbit.mx = e.clientX - st.left - st.width / 2;
    orbit.my = e.clientY - st.top - st.height / 2;
  });

  function applyBend() {
    const thresh = orbit.R * 0.62;
    items.forEach((it) => {
      const rad = ((orbit.angle + it.base) * DEG);
      const sx = Math.sin(rad) * orbit.R;
      const sy = -Math.sin(TILT * DEG) * (Math.cos(rad) * orbit.R);
      const d = Math.hypot(sx - orbit.mx, sy - orbit.my);
      if (d < thresh) {
        const k = (1 - d / thresh);
        it.el.classList.add('bent');
        it.browser.style.transition = 'transform .3s cubic-bezier(.34,1.56,.64,1)';
        it.browser.style.transform = `rotateY(${(sx - orbit.mx) * k * 0.03}deg) rotateX(${-(sy - orbit.my) * k * 0.03}deg) scale(1.02)`;
      } else {
        if (it.el.classList.contains('bent')) {
          it.el.classList.remove('bent');
          it.browser.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)';
          it.browser.style.transform = '';
        }
      }
    });
  }

  function orbitLoop(dt) {
    if (orbit.focusTarget != null) {
      const diff = ((orbit.focusTarget - orbit.angle + 540) % 360) - 180;
      orbit.angle += diff * clamp(dt * 6, 0, 0.2);
      orbit.vel = lerp(orbit.vel, 0, dt * 3);
      if (Math.abs(diff) < 0.4) orbit.focusTarget = null;
    } else {
      orbit.angle += (orbit.auto + orbit.vel) * dt;
      orbit.vel = lerp(orbit.vel, 0, dt * 1.8);
    }

    items.forEach((it) => {
      const effDeg = orbit.angle + it.base;
      const rad = effDeg * DEG;
      const x = Math.sin(rad) * orbit.R;
      const z = Math.cos(rad) * orbit.R;
      const cosv = Math.cos(rad);
      const scale = 0.72 + 0.34 * (0.5 + 0.5 * cosv);
      const opacity = 0.42 + 0.58 * (0.5 + 0.5 * cosv);
      it.el.style.transform = `translate(-50%,-50%) translate3d(${x}px,0,${z}px) scale(${scale})`;
      it.el.style.zIndex = Math.round(z) + 100;
      it.el.style.opacity = opacity;
      it.card.style.transform = `rotateY(${(-effDeg).toFixed(2)}deg)`;
    });

    if (finePointer && !reduced) applyBend();
  }

  /* ============================================================
     PROJECT DETAIL PANEL
     ============================================================ */
  const detail = document.createElement('div');
  detail.className = 'orbit-detail';
  const detailBackdrop = document.createElement('div');
  detailBackdrop.className = 'detail-backdrop';
  document.body.appendChild(detailBackdrop);
  document.body.appendChild(detail);

  function openDetail(i) {
    const p = PROJECTS[i];
    detail.innerHTML = `
      <button class="close" aria-label="Close" data-cursor="CLOSE">✕</button>
      <div class="detail-index">0${i + 1}</div>
      <div class="big">${p.name}</div>
      <div class="role">${p.category}</div>
      <p class="desc">${p.desc}</p>
      <div class="detail-hl">
        ${p.highlights.map((h, k) => `<span>0${k + 1} — ${h}</span>`).join('')}
      </div>
      <div class="detail-meta">
        <span>Year — ${p.year}</span>
        <span>Tags — ${p.tags.join(' · ')}</span>
      </div>`;
    detail.classList.add('open');
    detailBackdrop.classList.add('show');
    const close = $('.close', detail);
    close.addEventListener('click', (e) => { e.stopPropagation(); closeDetail(); });
  }
  function closeDetail() {
    detail.classList.remove('open');
    detailBackdrop.classList.remove('show');
    orbit.focusedIndex = -1;
  }
  detail.addEventListener('click', (e) => { if (e.target === detail) closeDetail(); });
  detailBackdrop.addEventListener('click', closeDetail);

  /* ============================================================
     MAIN rAF LOOP  (orbit + chrome)
     ============================================================ */
  let last = performance.now();
  function loop(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    updateChrome();
    orbitLoop(dt);
    requestAnimationFrame(loop);
  }

  /* ============================================================
     GOOGLE SHEETS FORM
     ============================================================ */
  const form = $('#contactForm');
  const formStatus = $('#formStatus');

  // ⬇ Replace with your Apps Script Web App URL (see GOOGLE_SHEETS.md)
  const SHEETS_URL = '';

  function validate() {
    let ok = true;
    $$('.field', form).forEach((f) => f.classList.remove('error'));
    const name = $('#name'), email = $('#email'), budget = $('#budget'), message = $('#message');
    if (!name.value.trim()) { fieldError(name, true); ok = false; }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    if (!email.value.trim() || !emailOk) { fieldError(email, true); ok = false; }
    const budgetVal = Number(budget.value);
    if (!budget.value.trim() || isNaN(budgetVal) || budgetVal < 0) { fieldError(budget, true); ok = false; }
    if (message.value.trim().length < 3) { fieldError(message, true); ok = false; }
    return ok;
  }
  function fieldError(input, isErr) {
    const f = input.closest('.field');
    f.classList.toggle('error', isErr);
    if (isErr) input.focus();
  }
  ['name','email','budget','message'].forEach((id) => {
    $('#' + id).addEventListener('input', () => { $('#' + id).closest('.field').classList.remove('error'); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) { formStatus.textContent = 'Please complete the highlighted fields.'; formStatus.className = 'form-status err'; return; }

    const payload = {
      name: $('#name').value.trim(),
      email: $('#email').value.trim(),
      budget: $('#budget').value,
      message: $('#message').value.trim(),
      submittedAt: new Date().toISOString()
    };

    const submitBtn = $('.btn--submit', form);
    const original = submitBtn.innerHTML;
    submitBtn.innerHTML = '<span class="btn-text">Sending…</span>';
    submitBtn.disabled = true;
    formStatus.className = 'form-status';
    formStatus.textContent = '';

    try {
      if (!SHEETS_URL) {
        await new Promise((r) => setTimeout(r, 900));
        console.log('[Site Mango] Form payload (backend not configured):', payload);
        formStatus.textContent = 'Backend not configured — payload logged to console.';
        formStatus.className = 'form-status err';
      } else {
        await fetch(SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        formStatus.textContent = 'Received. We’ll be in touch within one working day.';
        formStatus.className = 'form-status ok';
        form.reset();
      }
    } catch (err) {
      formStatus.textContent = 'Something went wrong sending your message. Please try again.';
      formStatus.className = 'form-status err';
      console.error(err);
    } finally {
      submitBtn.innerHTML = original;
      submitBtn.disabled = false;
    }
  });

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    updateChrome();
    resizeOrbit();
    requestAnimationFrame(loop);
  }

  window.addEventListener('load', init);
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(resizeOrbit, 200); });

  $('#toTop').addEventListener('click', () => { scrollToY(0); });

  if (document.readyState !== 'loading') init();
})();
