/* ============================================================
   SITE MANGO — main.js
   Vanilla JS: smooth scroll, cursor, orbital gallery,
   magnetic/tilt physics, reveals, Google Sheets form.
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

  /* ============================================================
     SMOOTH SCROLLER  (lerp transform of a fixed layer)
     ============================================================ */
  const scrollEl = $('#scroll');
  let spacer = $('.spacer');
  let contentH = 0;
  let targetY = 0;
  let currentY = 0;
  let native = reduced || isTouch;

  function measure() {
    contentH = scrollEl.scrollHeight;
    if (!spacer) { spacer = document.createElement('div'); spacer.className = 'spacer'; document.body.insertBefore(spacer, scrollEl); }
    // In smooth mode the fixed layer needs a real-height spacer to drive the
    // scrollbar; in native mode the content already flows in the document.
    spacer.style.height = (native ? 0 : contentH) + 'px';
  }

  function setupScrollMode() {
    if (native) {
      scrollEl.style.position = 'static';
      scrollEl.style.transform = 'none';
    }
  }

  function goTo(selector, offset = 74) {
    const el = $(selector);
    if (!el) return;
    if (native) {
      window.scrollTo({ top: el.offsetTop - offset, behavior: 'smooth' });
      return;
    }
    window.scrollTo({ top: Math.max(0, el.offsetTop - offset), behavior: 'auto' });
    targetY = window.scrollY;
  }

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
    document.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
    }, { passive: true });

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

    function cursorLoop() {
      if (CONTEXT.label) cursorLabel.textContent = CONTEXT.label;
      cursorDot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
      cursorRing.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(cursorLoop);
    }
    requestAnimationFrame(cursorLoop);
  }

  /* ============================================================
     PROGRESS + NAV SHRINK  (driven by scroll state)
     ============================================================ */
  const progressBar = $('#progress span');
  const nav = $('#nav');
  function updateChrome() {
    const p = contentH ? clamp(currentY / (contentH - window.innerHeight), 0, 1) : 0;
    progressBar.style.width = (p * 100) + '%';
    nav.classList.toggle('scrolled', currentY > 30);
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
     REVEALS
     ============================================================ */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        const i = Array.prototype.indexOf.call(en.target.parentNode.children, en.target);
        en.target.style.transitionDelay = (clamp(i, 0, 6) * 90) + 'ms';
        revealObserver.unobserve(en.target);
      }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach((el) => revealObserver.observe(el));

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
     NAVIGATION / MOBILE MENU
     ============================================================ */
  const burger = $('#navBurger');
  const menu = $('#menu');
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  });
  $$('#menu a').forEach((a, i) => { a.style.setProperty('--i', i); a.addEventListener('click', () => {
    menu.classList.remove('open'); burger.classList.remove('open');
  }); });

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const sel = a.getAttribute('href');
      if (sel === '#top') { window.scrollTo({ top: 0, behavior: native ? 'smooth' : 'auto' }); targetY = 0; return; }
      goTo(sel);
    });
  });

  /* ============================================================
     PROJECT DATA
     ============================================================ */
  const PROJECTS = [
    { name:'NOMA', client:'Spatial Studio', year:'2025', role:'Art Direction · Development', mk:'mk1',
      word:'NOMA', url:'noma.studio', desc:'An architectural portfolio where scale, light and restraint speak louder than words — a slow, gallery-like browse through concrete and shadow.', tags:['Art Direction','Editorial','GSAP'] },
    { name:'LUMEN', client:'Lighting Brand', year:'2025', role:'Web Design · Motion', mk:'mk2',
      word:'LUMEN', url:'lumen.light', desc:'A lighting house presented as a study in luminance — interfaces tuned to glow gently rather than shout, with motion that mirrors real light behaviour.', tags:['Brand','Motion','WebGL'] },
    { name:'ATELIER', client:'Fashion Editorial', year:'2024', role:'Art Direction · Build', mk:'mk3',
      word:'ATELIER', url:'atelier.mode', desc:'A seasonal lookbook rendered as a continuous cinematic scroll — fabric, form and typography cut from the same quiet cloth.', tags:['Editorial','E-commerce','CMS'] },
    { name:'FORMA', client:'Object Design', year:'2024', role:'Design · Development', mk:'mk4',
      word:'FORMA', url:'forma.objects', desc:'Precision-made objects deserve a precise stage. Monochrome product pages with surgical grid work and spring-loaded interaction.', tags:['Product','UI System','Animation'] },
    { name:'KINETIC', client:'Motion Studio', year:'2023', role:'Creative Direction · Dev', mk:'mk5',
      word:'KINETIC', url:'kinetic.mv', desc:'A showreel site that behaves like the work it showcases — every scroll a sequence, every hover a cut, every pixel timed.', tags:['Reel','Timeline','Scroll'] },
    { name:'AURA', client:'Audio Brand', year:'2026', role:'Identity · Experience', mk:'mk6',
      word:'AURA', url:'aura.sound', desc:'A listening brand built around atmosphere — haptic-feeling scroll, soft parallax, and a colour palette that stays politely in the dark.', tags:['Identity','Interaction','Sound'] }
  ];

  /* ============================================================
     ORBITAL GALLERY
     ============================================================ */
  const stage = $('.orbit-stage');
  const tiltEl = $('.orbit-tilt');
  const track = $('#orbitTrack');
  const hint = $('#orbitHint');
  const N = PROJECTS.length;
  const STEP = 360 / N;
  const R2D = 180 / Math.PI;

  const orbit = {
    angle: 0,          // degrees
    vel: 0,            // interaction velocity (deg/sec)
    auto: 3.4,         // constant slow drift (deg/sec)
    drag: false, lastX: 0, lastT: 0, moved: 0,
    focusTarget: null, focusedIndex: -1,
    R: 0, mx: 0, my: 0
  };

  const items = PROJECTS.map((p, i) => {
    const el = document.createElement('div');
    el.className = 'orbit-item';
    el.style.transformOrigin = 'center';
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
              <div class="mini-top"><span>${p.client}</span><span>${p.year}</span></div>
              <div class="mini-word">${p.word}</div>
              <div class="mini-bars"><i></i><i></i><i></i></div>
            </div>
            <span class="mini-num">0${i + 1}</span>
          </div>
        </div>
        <div class="orbit-meta"><span>${p.client}</span><b>${p.year}</b><span>LIVE</span></div>
      </div>`;
    const card = $('.orbit-card', el);
    const browser = $('.browser', el);
    el.addEventListener('mouseenter', () => { if (finePointer) { hint.textContent = 'CLICK TO FOCUS'; } });
    el.addEventListener('mouseleave', () => { if (finePointer) { hint.textContent = 'DRAG TO STEER · SCROLL TO SPEED'; } });
    track.appendChild(el);
    return { p, el, card, browser, i, base: i * STEP };
  });

  function resizeOrbit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = Math.min(vw * 0.62, vh * 0.55, 700);
    orbit.R = Math.max(230, w);
    stage.style.setProperty('--R', orbit.R + 'px');
  }
  resizeOrbit();

  /* pointer interaction */
  stage.addEventListener('pointerdown', (e) => {
    if (isTouch) return;
    orbit.drag = true; orbit.lastX = e.clientX; orbit.lastT = performance.now(); orbit.moved = 0;
    stage.setPointerCapture(e.pointerId);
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
      // click → focus nearest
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

  /* wheel speeds the orbit */
  window.addEventListener('wheel', (e) => {
    if (orbit.drag) return;
    orbit.vel = clamp(orbit.vel + e.deltaY * 0.02, -30, 30);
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
        const bend = k * 10;
        it.el.classList.add('bent');
        it.el.style.setProperty('--bendX', (-(sy - orbit.my) * k * 0.03) + 'deg');
        it.el.style.setProperty('--bendY', ((sx - orbit.mx) * k * 0.03) + 'deg');
        it.browser.style.transition = 'transform .3s cubic-bezier(.34,1.56,.64,1)';
        void it.browser.offsetWidth;
        it.browser.style.transform = `rotateY(var(--bendY,0)) rotateX(var(--bendX,0)) scale(1.02)`;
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
    // focus spring
    if (orbit.focusTarget != null) {
      const diff = ((orbit.focusTarget - orbit.angle + 540) % 360) - 180;
      orbit.angle += diff * clamp(dt * 6, 0, 0.2);
      orbit.vel = lerp(orbit.vel, 0, dt * 3);
      if (Math.abs(diff) < 0.4) { orbit.focusTarget = null; }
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
  document.body.appendChild(detail);

  function openDetail(i) {
    const p = PROJECTS[i];
    detail.innerHTML = `
      <button class="close" aria-label="Close" data-cursor="CLOSE">✕</button>
      <div class="big">${p.name}</div>
      <div class="role">${p.role}</div>
      <p class="desc">${p.desc}</p>
      <div class="detail-meta">
        <span>Client — ${p.client}</span>
        <span>Year — ${p.year}</span>
        <span>Tags — ${p.tags.join(' · ')}</span>
      </div>`;
    detail.classList.add('open');
    const close = $('.close', detail);
    close.addEventListener('click', (e) => { e.stopPropagation(); closeDetail(); });
    $('.close', detail).style.setProperty('--s', 0);
  }
  function closeDetail() {
    detail.classList.remove('open');
    orbit.focusedIndex = -1;
  }
  detail.addEventListener('click', (e) => { if (e.target === detail) closeDetail(); });

  /* ============================================================
     MAIN rAF LOOP  (scroll lerp + orbit + chrome)
     ============================================================ */
  let last = performance.now();
  function loop(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;

    if (!native) {
      targetY = window.scrollY;
      currentY = lerp(currentY, targetY, 0.09);
      scrollEl.style.transform = `translate3d(0,${-currentY.toFixed(2)}px,0)`;
    } else {
      currentY = window.scrollY;
    }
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

  const fieldIds = { name: 'name', email: 'email', budget: 'budget', message: 'message' };

  function validate() {
    let ok = true;
    $$('.field', form).forEach((f) => f.classList.remove('error'));
    const name = $('#name'), email = $('#email'), budget = $('#budget'), message = $('#message');
    if (!name.value.trim()) { fieldError(name, true); ok = false; }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    if (!email.value.trim() || !emailOk) { fieldError(email, true); ok = false; }
    if (!budget.value) { fieldError(budget, true); ok = false; }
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
        // Demo mode — no backend URL configured yet.
        await new Promise((r) => setTimeout(r, 900));
        console.log('[Site Mango] Form payload (backend not configured):', payload);
        formStatus.textContent = 'Backend not configured — payload logged to console.';
        formStatus.className = 'form-status err';
      } else {
        const res = await fetch(SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        // Apps Script redirects on success; no-cors resolves opaque.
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
  window.addEventListener('load', () => {
    measure();
    setupScrollMode();
    resizeOrbit();
    requestAnimationFrame(loop);
  });

  let rT;
  window.addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { measure(); resizeOrbit(); }, 200);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); });

  // top button
  $('#toTop').addEventListener('click', () => {
    if (native) window.scrollTo({ top: 0, behavior: 'smooth' });
    else { window.scrollTo({ top: 0, behavior: 'auto' }); targetY = 0; }
  });

  if (document.readyState !== 'loading') {
    measure(); setupScrollMode(); resizeOrbit(); requestAnimationFrame(loop);
  }
})();
