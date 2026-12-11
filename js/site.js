// ===== ANALYTICS =====
  // Cookieless visitor analytics (Umami Cloud): no cookies, no consent banner,
  // nothing visible on the page. Paste the website ID from the Umami dashboard
  // below. Loads only on the domains listed, so local testing never counts,
  // and skips anyone whose browser sends Do Not Track.
  const ANALYTICS = {
    umamiWebsiteId: '',
    domains: 'www.titanwall.com',
  };
  const trackQueue = [];
  function track(name, data) {
    try {
      if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, data);
      else if (trackQueue.length < 50) trackQueue.push([name, data]);
    } catch (e) {}
  }
  (function loadAnalytics(){
    if (!ANALYTICS.umamiWebsiteId) return;
    const hosts = ANALYTICS.domains.split(',').map(d => d.trim());
    if (!hosts.includes(location.hostname)) return;
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.dataset.websiteId = ANALYTICS.umamiWebsiteId;
    s.dataset.domains = ANALYTICS.domains;
    s.dataset.doNotTrack = 'true';
    s.addEventListener('load', () => { trackQueue.splice(0).forEach(([n, d]) => track(n, d)); });
    document.head.appendChild(s);
  })();
  // the clicks that matter for leads, recorded wherever they happen
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    const page = location.pathname.split('/').pop() || 'index.html';
    if (href.startsWith('tel:')) track('Phone click', { page });
    else if (href.startsWith('mailto:')) track('Email click', { page });
    else if (/instagram\.com/.test(href)) track('Instagram click', { page });
    else if (/#contact$/.test(href) || a.dataset.interest || /[?&]interest=/.test(href))
      track('Quote button click', { page, label: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60) });
  }, true);

  // ===== INTRO ANIMATION =====
  // Dismissible at any time, and shown once per browser session rather than
  // on every page load — nobody should be gated behind the same animation twice.
  const introOverlay = document.getElementById('introOverlay');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let introSeen = false;
  try { introSeen = sessionStorage.getItem('tw_intro') === '1'; } catch (e) {}

  if (introOverlay) {
    // skip it when arriving for a specific section (e.g. a Quote link from another page),
    // since the intro locks scrolling and would stop the jump to that section
    if (prefersReduced || introSeen || location.hash) {
      introOverlay.remove();
    } else {
      try { sessionStorage.setItem('tw_intro', '1'); } catch (e) {}
      document.documentElement.style.overflow = 'hidden';

      let dismissed = false;
      const dismissIntro = () => {
        if (dismissed) return;
        dismissed = true;
        introOverlay.classList.add('hide');
        document.documentElement.style.overflow = '';
        window.removeEventListener('keydown', dismissIntro);
        window.removeEventListener('wheel', dismissIntro);
        window.removeEventListener('touchstart', dismissIntro);
        window.setTimeout(() => introOverlay.remove(), 650);
      };

      introOverlay.addEventListener('click', dismissIntro);
      window.addEventListener('keydown', dismissIntro);
      window.addEventListener('wheel', dismissIntro, { passive: true });
      window.addEventListener('touchstart', dismissIntro, { passive: true });

      // light-drawn logo: ~2.7s, then the overlay fades out; never holds the page longer than 4s
      if (introOverlay.classList.contains('intro-light')) {
        playLightIntro(introOverlay, dismissIntro);
        window.setTimeout(dismissIntro, 4000);
      } else {
        window.setTimeout(dismissIntro, 2100);
      }
    }
  }


  // Lines of light trace the Titanwall cube (isometric), shoot past its corners,
  // then the drawing rushes toward the camera with a soft burst of light.
  function playLightIntro(root, done) {
    const NS = 'http://www.w3.org/2000/svg';
    const G = { BLUE: root.querySelector('.il-blue g'), INK: root.querySelector('.il-cyan g') };
    const CORE = { BLUE: '#c9d8ff', INK: '#eaf6ff' };
    const bloom = root.querySelector('.il-bloom');
    if (!G.BLUE || !G.INK || !bloom) { window.setTimeout(done, 300); return; }
    const K = 16.5, C = Math.cos(Math.PI / 6);
    const P = (x, y, z) => [(x - y) * C * K - 12, ((x + y) * 0.5 - z) * K + 4];
    const ZS = 8.4, ZT = 6.9, ZP = 4.4, P0 = 3.4, P1 = 8.2, T0 = 5.6, D = 1.5;
    const L = a => a.map(([x, z]) => [x, 10, z]), R = a => a.map(([y, z]) => [10, y, z]);
    const segs = [], seen = new Set();
    const key = (a, b) => [a, b].map(p => p.map(v => v.toFixed(2)).join(',')).sort().join('|');
    const poly = (arr, col, closed = true) => {
      for (let i = 0; i < arr.length - (closed ? 0 : 1); i++) {
        const a = arr[i], b = arr[(i + 1) % arr.length], k = key(a, b);
        if (!seen.has(k)) { seen.add(k); segs.push([a, b, col]); }
      }
    };
    const slab = [[0, 10], [0, ZS], [T0, ZS], [T0, ZT], [10, ZT], [10, 10]];
    const pocket = [[P0, ZS], [P0, ZP], [P1, ZP], [P1, ZT]];
    poly([[0, 0, 10], [10, 0, 10], [10, 10, 10], [0, 10, 10]], 'BLUE');
    poly(L(slab), 'BLUE', false); poly(R(slab), 'BLUE', false);
    poly([[10, 10, ZT], [10, 10, 0]], 'INK', false);
    poly(L([[0, ZS], [0, 0], [10, 0]]), 'INK', false); poly(R([[0, ZS], [0, 0], [10, 0]]), 'INK', false);
    poly(L(pocket), 'INK', false); poly(R(pocket), 'INK', false);
    poly(L(pocket).map(([x, y, z]) => [x, y - D, z]), 'INK', false);
    poly(R(pocket).map(([x, y, z]) => [x - D, y, z]), 'INK', false);
    const mk = (a, b, col) => {
      const e = document.createElementNS(NS, 'line'); e.setAttribute('class', 'ln'); e.setAttribute('stroke', CORE[col]); G[col].appendChild(e);
      const h = document.createElementNS(NS, 'circle'); h.setAttribute('fill', '#ffffff'); G[col].appendChild(h);
      return { e, h, A: P(...a), B: P(...b), seed: Math.random() };
    };
    const lines = segs.map(([a, b, c]) => mk(a, b, c));
    const ext = [[[10, 10, 10], [1, 0, 0], 'BLUE'], [[10, 10, 10], [0, 1, 0], 'BLUE'], [[10, 10, 0], [0, 0, -1], 'INK'], [[0, 10, ZS], [-1, 0, 0], 'INK'],
                 [[10, 0, ZS], [0, -1, 0], 'BLUE'], [[10, 10, ZT], [1, 0, 0], 'INK'], [[10, 10, ZT], [0, 1, 0], 'INK']];
    const exts = ext.map(([p, d, c]) => mk(p, [p[0] + d[0] * 40, p[1] + d[1] * 40, p[2] + d[2] * 40], c));
    const O = P(10, 10, ZT);
    const cb = (x1, y1, x2, y2) => t => {
      let a = 0, b = 1, m;
      for (let i = 0; i < 22; i++) { m = (a + b) / 2; const u = 1 - m, x = 3 * u * u * m * x1 + 3 * u * m * m * x2 + m * m * m; if (x < t) a = m; else b = m; }
      m = (a + b) / 2; const u = 1 - m; return 3 * u * u * m * y1 + 3 * u * m * m * y2 + m * m * m;
    };
    const eDraw = cb(.33, 0, .2, 1), eExt = cb(.5, 0, .2, 1), eZoom = cb(.55, 0, .6, 1), eBloom = cb(.3, 0, .3, 1);
    const prog = (t, s, d, e) => { const x = (t - s) / d; return x <= 0 ? 0 : x >= 1 ? 1 : e(x); };
    const draw = (o, k, t, z) => {
      const x = o.A[0] + (o.B[0] - o.A[0]) * k, y = o.A[1] + (o.B[1] - o.A[1]) * k;
      o.e.setAttribute('x1', o.A[0]); o.e.setAttribute('y1', o.A[1]); o.e.setAttribute('x2', x); o.e.setAttribute('y2', y);
      o.e.style.opacity = k > 0 ? (k < 1 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 0.09 + o.seed * 20)) : 1) : 0;   // lights strike on
      o.h.setAttribute('cx', x); o.h.setAttribute('cy', y); o.h.setAttribute('r', (2.6 / z).toFixed(2));
      o.h.style.opacity = k > 0 && k < 1 ? 1 : 0;
    };
    const FADE = 2650;
    let t0 = 0, left = false;
    const frame = now => {
      if (!root.isConnected) return;
      if (!t0) t0 = now;
      const t = now - t0;
      const z = 1 + 1.6 * prog(t, 1450, 1300, eZoom);
      lines.forEach((o, i) => draw(o, prog(t, 150 + i * 42, 340, eDraw), t, z));
      exts.forEach((o, i) => draw(o, prog(t, 1100 + i * 60, 900, eExt), t, z));
      const tf = 'translate(' + O[0] + ' ' + O[1] + ') scale(' + z + ') translate(' + (-O[0]) + ' ' + (-O[1]) + ')';
      G.BLUE.setAttribute('transform', tf); G.INK.setAttribute('transform', tf);
      const b = prog(t, 2050, 900, eBloom), sz = Math.max(innerWidth, innerHeight) * (0.2 + 2.6 * b);
      bloom.style.width = bloom.style.height = sz + 'px'; bloom.style.marginLeft = bloom.style.marginTop = (-sz / 2) + 'px';
      bloom.style.opacity = b > 0 ? Math.sin(Math.PI * Math.min(1, b * 1.15)).toFixed(3) : 0;
      if (t >= FADE && !left) { left = true; done(); }
      if (t < 3500) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // ===== MOBILE NAV =====
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  const mqMobileNav = window.matchMedia('(max-width: 1080px)');

  // Keep collapsed links out of the tab order. Without this, keyboard and
  // switch-control users tab into four invisible links.
  const syncNavInert = () => {
    const collapsed = mqMobileNav.matches && !navLinks.classList.contains('open');
    navLinks.inert = collapsed;
    navLinks.setAttribute('aria-hidden', collapsed ? 'true' : 'false');
  };

  const setNav = (open) => {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    syncNavInert();
  };

  navToggle.addEventListener('click', () => setNav(!navLinks.classList.contains('open')));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setNav(false)));

  // Escape closes the menu and returns focus to the toggle
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      setNav(false);
      navToggle.focus();
    }
  });

  mqMobileNav.addEventListener('change', () => setNav(false));
  syncNavInert();

  // Drive the mobile menu's top offset from the real header height
  const header = document.querySelector('header');
  const syncHeaderHeight = () => {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  };
  syncHeaderHeight();
  window.addEventListener('resize', syncHeaderHeight);

  // ===== HERO VIDEO =====
  // Picks the encode that matches the viewport so phones don't pull the 3.3MB
  // desktop file, and drops to the poster frame entirely under reduced-motion
  // or Save-Data.
  (function initHeroVideo(){
    const video = document.getElementById('heroVideo');
    const poster = document.getElementById('heroPoster');
    if (!video) return;

    const saveData = navigator.connection && navigator.connection.saveData;
    if (prefersReduced || saveData) {
      video.remove();
      poster.hidden = false;
      return;
    }

    const variant = window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
    [['webm','video/webm'],['mp4','video/mp4']].forEach(([ext, type]) => {
      const s = document.createElement('source');
      s.src = 'assets/hero-' + variant + '.' + ext;
      s.type = type;
      video.appendChild(s);
    });
    // preload="none" + sources appended after parse means the autoplay
    // attribute alone won't start it, and play() before any data buffers is
    // rejected — so wait for the first frame, then kick it.
    video.addEventListener('loadeddata', () => { video.play().catch(() => {}); }, { once: true });
    video.load();

    // if it can't play at all, fall back to the still
    video.addEventListener('error', () => { video.remove(); poster.hidden = false; }, true);

    // don't burn battery decoding frames nobody can see
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else video.play().catch(() => {});
    });
  })();

  // ===== STAT COUNTERS =====
  // Numbers roll up once, when the card first scrolls into view.
  (function initCounters(){
    const nums = document.querySelectorAll('[data-count-to]');
    // non-numeric stats ("Zero") can't roll — fade them in on the same beat
    const words = document.querySelectorAll('[data-count-word]');
    if (!nums.length && !words.length) return;

    // thousands separators, so 24600 reads as 24,600
    const fmt = (n) => n.toLocaleString('en-CA');

    const run = (el) => {
      const target = parseInt(el.dataset.countTo, 10);
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      const paint = (n) => { el.textContent = prefix + fmt(n) + suffix; };
      if (prefersReduced) { paint(target); return; }

      const duration = 1400;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        // ease-out cubic: fast off the line, settles onto the number
        const eased = 1 - Math.pow(1 - p, 3);
        paint(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    words.forEach(w => { if (!prefersReduced) { w.style.opacity = '0'; w.style.transition = 'opacity .6s ease'; } });

    const cio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        if (e.target.hasAttribute('data-count-word')) e.target.style.opacity = '1';
        else run(e.target);
        cio.unobserve(e.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
    [...nums, ...words].forEach(n => cio.observe(n));
  })();

  // ===== R-VALUE BARS =====
  // Bars grow from zero when the comparison scrolls into view, so the
  // difference between the two walls reads as a movement, not a static graphic.
  (function initBars(){
    const bars = document.querySelectorAll('[data-bar]');
    if (!bars.length) return;

    const fill = (el) => {
      const pct = el.dataset.bar + '%';
      if (prefersReduced) { el.style.transition = 'none'; el.style.width = pct; return; }
      requestAnimationFrame(() => { el.style.width = pct; });
    };

    const bio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { fill(e.target); bio.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    bars.forEach(b => bio.observe(b));
  })();

  // ===== CONTACT FORM =====
  // Sends quote requests to the inbox tied to the Web3Forms access key in the
  // form's hidden access_key field. Without JS the same form posts directly
  // and lands on thanks.html. With no key set yet, falls back to mailto.
  const quoteForm = document.getElementById('quoteForm');

  // project pages share this script but carry no form
  if (quoteForm) {

  const formStatus = document.getElementById('formStatus');
  const quoteSubmit = document.getElementById('quoteSubmit');
  const quoteDone = document.getElementById('quoteDone');
  const SEND_LABEL = quoteSubmit.textContent;
  // quote requests go to Valerie; must match the inbox the Web3Forms key was created with
  const FALLBACK_EMAIL = 'valerie@titanwall.com';
  const FALLBACK_PHONE = '(780) 913-4718';
  const DRAFT_KEY = 'tw_quote_draft';
  const DRAFT_FIELDS = ['name', 'email', 'phone', 'project_type', 'location', 'building_size', 'message'];
  const el = (n) => quoteForm.elements[n];

  const showStatus = (html, kind) => {
    formStatus.innerHTML = html;
    formStatus.className = 'form-status ' + kind;
    formStatus.hidden = false;
  };
  const clearStatus = () => { formStatus.hidden = true; formStatus.textContent = ''; };

  const setFieldError = (name, msg) => {
    const input = el(name), err = document.getElementById(name + '-err');
    if (!input || !err) return;
    if (msg) { input.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; }
    else { input.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
  };

  const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  const validators = {
    name: v => v ? '' : 'Please add your name.',
    email: v => !v ? 'Please add your email so we can reply.' : (EMAIL_RE.test(v) ? '' : 'That email address doesn\u2019t look right.'),
    phone: v => !v || v.replace(/\D/g, '').length >= 7 ? '' : 'That phone number looks too short.',
    message: v => v ? '' : 'Please tell us a little about the project.',
  };
  const validate = () => {
    let first = null;
    for (const [name, check] of Object.entries(validators)) {
      const msg = check(el(name).value.trim());
      setFieldError(name, msg);
      if (msg && !first) first = el(name);
    }
    return first;
  };
  // re-check a field as soon as it's corrected, not on every keystroke before that
  Object.keys(validators).forEach(name => {
    el(name).addEventListener('input', () => {
      if (el(name).getAttribute('aria-invalid') === 'true') setFieldError(name, validators[name](el(name).value.trim()));
    });
    el(name).addEventListener('blur', () => {
      const v = el(name).value.trim();
      if (v) setFieldError(name, validators[name](v));
    });
  });

  // keep a draft for the session so a reload or a wander to another page
  // doesn't lose what someone typed
  const saveDraft = () => {
    try {
      const d = {}; DRAFT_FIELDS.forEach(n => { d[n] = el(n).value; });
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (e) {}
  };
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
    if (d) DRAFT_FIELDS.forEach(n => { if (d[n] && !el(n).value) el(n).value = d[n]; });
  } catch (e) {}
  quoteForm.addEventListener('input', saveDraft);
  quoteForm.addEventListener('change', saveDraft);

  let started = false;
  quoteForm.addEventListener('focusin', () => { if (!started) { started = true; track('Quote form started'); } });

  const setBusy = (busy) => {
    quoteSubmit.disabled = busy;
    quoteForm.setAttribute('aria-busy', String(busy));
    quoteSubmit.innerHTML = busy ? '<span class="spin" aria-hidden="true"></span>Sending\u2026' : SEND_LABEL;
  };

  const contactLine = `email <a href="mailto:${FALLBACK_EMAIL}">${FALLBACK_EMAIL}</a> or call <a href="tel:+17809134718">${FALLBACK_PHONE}</a>`;

  const showDone = (name, email) => {
    const first = name.split(/\s+/)[0];
    document.getElementById('quoteDoneTitle').textContent = `Thanks, ${first} \u2014 your inquiry is in.`;
    const body = document.getElementById('quoteDoneBody');
    body.textContent = 'We\u2019ll reply to ';
    const b = document.createElement('b'); b.textContent = email; body.appendChild(b);
    body.appendChild(document.createTextNode(', usually within one business day.'));
    quoteForm.hidden = true;
    quoteDone.hidden = false;
    quoteDone.focus();
  };

  document.getElementById('quoteAgain').addEventListener('click', () => {
    quoteDone.hidden = true;
    quoteForm.hidden = false;
    clearStatus();
    el('message').value = '';
    el('message').focus();
  });

  quoteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (quoteSubmit.disabled) return;
    clearStatus();

    const firstBad = validate();
    if (firstBad) {
      showStatus('Please fix the highlighted fields.', 'err');
      firstBad.focus();
      track('Quote form invalid');
      return;
    }

    const v = n => el(n).value.trim();
    const name = v('name'), email = v('email'), message = v('message');
    const topic = quoteForm.dataset.interest || '';
    const projectType = v('project_type');

    // honeypot ticked: behave as if it worked, send nothing
    if (el('botcheck').checked) {
      try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {}
      quoteForm.reset();
      showDone(name, email);
      return;
    }

    const key = v('access_key');
    if (!key) {
      // not connected yet: hand over a mailto the visitor can finish
      const subject = encodeURIComponent((topic || projectType ? (topic || projectType) + ' \u2014 ' : '') + 'Project inquiry from ' + name);
      const lines = [message, '', '\u2014 ' + name, email];
      if (v('phone')) lines.push(v('phone'));
      if (v('location')) lines.push('Location: ' + v('location'));
      if (v('building_size')) lines.push('Building size: ' + v('building_size'));
      window.location.href = `mailto:${FALLBACK_EMAIL}?subject=${subject}&body=${encodeURIComponent(lines.join('\n'))}`;
      showStatus(`Opening your email app with this inquiry ready to send. If nothing happens, ${contactLine}.`, 'ok');
      return;
    }

    const about = topic || projectType;
    const payload = {
      access_key: key,
      subject: `New quote request: ${name}${about ? ' \u2014 ' + about : ''}`,
      from_name: 'Titanwall website',
      replyto: email,
      botcheck: false,
      'Name': name,
      'Email': email,
      'Phone': v('phone') || '\u2014',
      'Project type': projectType || '\u2014',
      'Build location': v('location') || '\u2014',
      'Building size': v('building_size') || '\u2014',
      'Asked about': topic || '\u2014',
      'Project details': message,
      'Sent from': location.href.split('#')[0],
    };

    setBusy(true);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      let data = {};
      try { data = await res.json(); } catch (_) {}

      if (res.ok && data.success) {
        try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {}
        quoteForm.reset();
        delete quoteForm.dataset.interest;
        const chip = document.getElementById('formInterest'); if (chip) chip.hidden = true;
        showDone(name, email);
        track('Quote submitted', { type: projectType || 'unspecified', topic: topic || 'none' });
        return;
      }
      const reason = res.status === 429 ? 'rate-limited' : ('http-' + res.status);
      track('Quote failed', { reason });
      showStatus(res.status === 429
        ? `Too many attempts in a short time. Please wait a minute and try again, or ${contactLine}.`
        : `Sorry \u2014 that didn\u2019t go through. Your message is still here; try again, or ${contactLine}.`, 'err');
    } catch (err) {
      const offline = navigator.onLine === false;
      track('Quote failed', { reason: err.name === 'AbortError' ? 'timeout' : (offline ? 'offline' : 'network') });
      showStatus(offline
        ? `You appear to be offline. Your message is still here \u2014 send it once you\u2019re reconnected, or ${contactLine}.`
        : `We couldn\u2019t reach our server. Your message is still here; try again, or ${contactLine}.`, 'err');
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  });

  } // end form guard

  // scroll reveal
  const revealEls = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => io.observe(el));

  // ===== R-VALUE CORE SELECTOR =====
  // The EPS / GPS swatches set data-core on the section; CSS swaps the core
  // texture in every cutaway and highlights the matching R-values.
  (function initCoreSelector(){
    const rv = document.querySelector('.rv[data-core]');
    if (!rv) return;
    const buttons = rv.querySelectorAll('[data-set-core]');
    const label = rv.querySelector('[data-core-label]');
    buttons.forEach(btn => btn.addEventListener('click', () => {
      const core = btn.dataset.setCore;
      rv.dataset.core = core;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      if (label) label.textContent = core.toUpperCase();
    }));
  })();

  // ===== INSIDE THE BUILD: X-RAY WALKTHROUGH =====
  // The building stays pinned while the steps scroll past; whichever step sits
  // nearest the reading line lights up its part of the building. The numbered
  // pins on the building jump to the matching step.
  (function initXray(){
    const xray = document.querySelector('.xray');
    if (!xray) return;
    const steps = [...xray.querySelectorAll('.xr-step')];
    const pins = [...xray.querySelectorAll('.xr-pin')];
    const dims = [...xray.querySelectorAll('.xr-dim')];
    const outs = [...xray.querySelectorAll('.xr-out')];
    const phone = window.matchMedia('(max-width: 760px)');
    // mid-screen on desktop; on phones, below the pinned building
    const readingLine = () => window.innerHeight * (phone.matches ? 0.74 : 0.5);
    let current;

    const activate = (zone) => {
      if (zone === current) return;
      current = zone;
      xray.dataset.active = zone || '';
      steps.forEach(s => s.classList.toggle('is-active', s.dataset.zone === zone));
      pins.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.zone === zone)));
      dims.forEach(d => d.classList.toggle('on', d.dataset.zone === zone));
      outs.forEach(o => o.classList.toggle('on', o.dataset.zone === zone));
    };

    let ticking = false;
    const update = () => {
      ticking = false;
      const line = readingLine();
      const first = steps[0].getBoundingClientRect();
      const last = steps[steps.length - 1].getBoundingClientRect();
      if (first.top > line || last.bottom < line) { activate(null); return; }
      let best = null, bestDist = Infinity;
      steps.forEach(s => {
        const r = s.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - line);
        if (d < bestDist) { bestDist = d; best = s; }
      });
      activate(best.dataset.zone);
    };
    const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();

    pins.forEach(pin => pin.addEventListener('click', () => {
      const step = steps.find(s => s.dataset.zone === pin.dataset.zone);
      if (!step) return;
      const r = step.getBoundingClientRect();
      window.scrollTo({
        top: window.scrollY + r.top + r.height / 2 - readingLine(),
        behavior: prefersReduced ? 'auto' : 'smooth'
      });
      activate(pin.dataset.zone);
    }));
  })();

  // ===== BASE PLATE STEP-THROUGH =====
  // The drawing builds up with each step; component chips highlight their part.
  // Without JS the section shows the finished drawing and every step as a list.
  (function initBasePlate(){
    const bp = document.querySelector('.bp');
    if (!bp) return;
    bp.classList.add('js');

    const stage = bp.querySelector('.bp-stage');
    const tabs = [...bp.querySelectorAll('[role="tab"]')];
    const panels = [...bp.querySelectorAll('.bp-step')];
    const prev = bp.querySelector('.bp-prev');
    const next = bp.querySelector('.bp-next');
    const num = bp.querySelector('[data-bp-num]');
    const bars = [...bp.querySelectorAll('.bp-progress i')];
    const chips = [...bp.querySelectorAll('.bp-chip')];
    const LAST = tabs.length;
    let step = 1;

    const clearHighlight = () => {
      stage.removeAttribute('data-hl');
      chips.forEach(c => c.setAttribute('aria-pressed', 'false'));
    };

    const setStep = (n, opts = {}) => {
      step = Math.max(1, Math.min(LAST, n));
      bp.dataset.step = stage.dataset.step = step;
      stage.querySelectorAll('[data-from]').forEach(g => {
        const from = +g.dataset.from;
        g.classList.toggle('on', from <= step);
        g.classList.toggle('now', from === step);
      });
      stage.querySelectorAll('[data-only]').forEach(g => g.classList.toggle('on', +g.dataset.only === step));
      // restart this step's entrance animation
      stage.classList.remove('play'); void stage.offsetWidth; stage.classList.add('play');

      tabs.forEach((t, i) => {
        const selected = i + 1 === step;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        t.classList.toggle('done', i + 1 < step);
      });
      panels.forEach((p, i) => p.classList.toggle('is-on', i + 1 === step));
      bars.forEach((b, i) => b.classList.toggle('on', i < step));
      num.textContent = String(step).padStart(2, '0');
      prev.disabled = step === 1;
      next.innerHTML = step === LAST ? 'Start over &#8634;' : 'Next step &#8594;';
      if (opts.focus) tabs[step - 1].focus();
      if (!opts.keepHighlight) clearHighlight();
    };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setStep(i + 1));
      t.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 2, ArrowLeft: i, Home: 1, End: LAST }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        setStep(to > LAST ? 1 : to < 1 ? LAST : to, { focus: true });
      });
    });
    prev.addEventListener('click', () => setStep(step - 1));
    next.addEventListener('click', () => setStep(step === LAST ? 1 : step + 1));

    chips.forEach(chip => chip.addEventListener('click', () => {
      if (chip.getAttribute('aria-pressed') === 'true') { clearHighlight(); return; }
      if (step < LAST) setStep(LAST, { keepHighlight: true });   // every part exists on the last step
      stage.dataset.hl = chip.dataset.part;
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    }));

    setStep(1);
    // replay step 1 the first time the section comes into view
    const seen = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) { if (step === 1) setStep(1); seen.disconnect(); }
    }, { threshold: 0.35 });
    seen.observe(stage);
  })();

  // ===== EXPANDING CARD GRIDS =====
  // One detail panel open at a time, placed directly under the row of the card
  // that opened it (so on phones it sits right under the card you tapped).
  document.querySelectorAll('[data-xp]').forEach(grid => {
    const cards = [...grid.querySelectorAll('.xp-card')];
    const panels = cards.map(c => document.getElementById(c.getAttribute('aria-controls')));
    let openIdx = -1;

    const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
    const place = () => {
      const cols = columns();
      cards.forEach((c, i) => { c.style.order = i * 10; });
      panels.forEach((p, i) => {
        const rowEnd = Math.min(cards.length - 1, Math.floor(i / cols) * cols + cols - 1);
        p.style.order = rowEnd * 10 + 5;
      });
    };

    const close = () => {
      if (openIdx < 0) return;
      cards[openIdx].setAttribute('aria-expanded', 'false');
      panels[openIdx].hidden = true;
      openIdx = -1;
    };
    const open = (i) => {
      close();
      openIdx = i;
      cards[i].setAttribute('aria-expanded', 'true');
      panels[i].hidden = false;
      const r = panels[i].getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0) {
        panels[i].scrollIntoView({ block: 'nearest', behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    };

    cards.forEach((c, i) => c.addEventListener('click', () => (openIdx === i ? close() : open(i))));
    grid.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openIdx >= 0) { const c = cards[openIdx]; close(); c.focus(); }
    });
    place();
    window.addEventListener('resize', place);
  });

  // ===== ACCORDIONS =====
  document.querySelectorAll('.xp-acc').forEach(acc => {
    const items = [...acc.querySelectorAll('.process-step')];
    items.forEach(item => {
      const btn = item.querySelector('.ps-toggle');
      const body = item.querySelector('.ps-body');
      btn.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach(other => {
          const on = other === item && willOpen;
          other.classList.toggle('is-open', on);
          other.querySelector('.ps-toggle').setAttribute('aria-expanded', String(on));
          other.querySelector('.ps-body').inert = !on;
        });
        if (willOpen) body.querySelector('img')?.setAttribute('loading', 'eager');
        // keep the clicked step still while the one above it collapses
        const top0 = btn.getBoundingClientRect().top;
        const t0 = performance.now();
        const hold = () => {
          const d = btn.getBoundingClientRect().top - top0;
          if (Math.abs(d) > 0.5) window.scrollBy(0, d);
          if (performance.now() - t0 < 520) requestAnimationFrame(hold);
        };
        requestAnimationFrame(hold);
      });
    });
  });

  // ===== "ASK ABOUT THIS" → QUOTE FORM =====
  // Links carry ?interest=...; on the homepage the topic is shown above the
  // form and seeded into the message. Same-page links skip the reload.
  (function initInterest(){
    const form = document.getElementById('quoteForm');
    if (!form) return;
    const chip = document.getElementById('formInterest');
    const label = chip.querySelector('b');
    let seeded = '';

    const apply = (topic, flash) => {
      topic = (topic || '').trim().slice(0, 80);
      if (!topic) return;
      label.textContent = topic;
      chip.hidden = false;
      form.dataset.interest = topic;
      const typeMap = { 'Commercial build': 'Commercial / industrial', 'Grow facility': 'Commercial / industrial', 'Residential build': 'Residential home', 'Affordable housing build': 'Multi-unit / affordable', 'Custom build': 'Custom build', '2027 spring build': 'Custom build' };
      if (typeMap[topic] && form.project_type && !form.project_type.value) form.project_type.value = typeMap[topic];
      const msg = form.message;
      const line = `I'd like to ask about ${topic}.`;
      if (!msg.value.trim() || msg.value === seeded) { msg.value = line + '\n\n'; seeded = msg.value; }
      if (flash) { chip.classList.remove('form-flash'); void chip.offsetWidth; chip.classList.add('form-flash'); }
    };
    chip.querySelector('button').addEventListener('click', () => {
      chip.hidden = true; delete form.dataset.interest;
      if (form.message.value === seeded) form.message.value = '';
      seeded = '';
      const url = new URL(location.href); url.searchParams.delete('interest'); history.replaceState(null, '', url);
    });

    const fromUrl = new URLSearchParams(location.search).get('interest');
    if (fromUrl) apply(fromUrl, true);

    document.querySelectorAll('a[data-interest]').forEach(a => a.addEventListener('click', (e) => {
      e.preventDefault();
      apply(a.dataset.interest, true);
      document.getElementById('contact').scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      setTimeout(() => form.name.focus({ preventScroll: true }), prefersReduced ? 0 : 650);
    }));
  })();

  // =====================================================================
  // ROUND 2 INTERACTIONS
  // =====================================================================
  const smooth = () => (prefersReduced ? 'auto' : 'smooth');
  // radio-style segmented control: returns a setter
  const radioGroup = (buttons, onChange) => {
    const set = (btn, fire = true) => {
      buttons.forEach(b => b.setAttribute('aria-checked', String(b === btn)));
      if (fire) onChange(btn);
    };
    buttons.forEach(b => b.addEventListener('click', () => set(b)));
    return set;
  };

  // ---- #1 exploded drawing: find a part ----
  (function initExploded(){
    const wrap = document.querySelector('[data-ex]');
    if (!wrap) return;
    const btns = [...document.querySelectorAll('.ex-hl')];
    const zones = [...wrap.querySelectorAll('[data-zone]')];
    let current = null;
    const show = (btn) => {
      current = btn;
      btns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      if (!btn) { wrap.removeAttribute('data-hl'); zones.forEach(z => z.classList.remove('on')); return; }
      const want = btn.dataset.hl.split(' ');
      wrap.dataset.hl = btn.dataset.hl;
      zones.forEach(z => z.classList.toggle('on', want.includes(z.dataset.zone)));
    };
    btns.forEach(b => {
      b.addEventListener('click', () => show(current === b ? null : b));
      // preview on hover for mouse users, without losing a click-selected part
      b.addEventListener('mouseenter', () => { if (!current) { const w = b.dataset.hl.split(' '); wrap.dataset.hl = b.dataset.hl; zones.forEach(z => z.classList.toggle('on', w.includes(z.dataset.zone))); } });
      b.addEventListener('mouseleave', () => { if (!current) show(null); });
    });
  })();

  // ---- #5 comparison table ----
  (function initCompare(){
    const ctl = document.querySelector('[data-cmp-controls]');
    if (!ctl) return;
    const table = document.querySelector('.cmp-table');
    const diff = ctl.querySelector('[data-cmp-diff]');
    const rows = [...table.tBodies[0].rows];
    const markOf = (cell) => (cell.querySelector('.mark') || {}).className || cell.textContent;
    const apply = () => {
      const show = table.dataset.show;
      rows.forEach(r => {
        const own = markOf(r.cells[1]), osb = markOf(r.cells[2]), stick = markOf(r.cells[3]);
        const same = show === 'osb' ? own === osb : show === 'stick' ? own === stick : (own === osb && own === stick);
        r.classList.toggle('is-filtered-out', diff.checked && same);
      });
    };
    radioGroup([...ctl.querySelectorAll('[data-cmp]')], (b) => { table.dataset.show = b.dataset.cmp; apply(); });
    diff.addEventListener('change', apply);
  })();

  // ---- #6 thickness picker ----
  (function initThickness(){
    const tp = document.querySelector('[data-tp]');
    if (!tp) return;
    const DATA = {
      '4.5':  { eps: 16, gps: null, uses: 'Cladding, fences, and interior walls' },
      '6.5':  { eps: 23, gps: 29, uses: 'Cladding, exterior walls, basement floors' },
      '8.5':  { eps: 29, gps: 38, uses: 'Basement walls, larger shop walls, roofs' },
      '10.25':{ eps: 37, gps: 48, uses: 'Roofs' },
    };
    const table = document.querySelector('.tp-table');
    const rows = table ? [...table.tBodies[0].rows] : [];
    const tBtns = [...tp.querySelectorAll('[data-t]')];
    const cBtns = [...tp.querySelectorAll('[data-c]')];
    const rv = tp.querySelector('[data-tp-rv]'), sub = tp.querySelector('[data-tp-sub]');
    const bar = tp.querySelector('[data-tp-bar]'), uses = tp.querySelector('[data-tp-uses]');
    let t = '6.5', c = 'eps';
    const render = () => {
      const d = DATA[t]; const val = d[c];
      rv.textContent = val ? 'R-' + val : 'Not listed';
      sub.textContent = `${t}″ panel · ${c.toUpperCase()} core` + (val ? '' : ' — GPS isn’t listed at this thickness');
      bar.style.width = val ? (val / 48 * 100) + '%' : '0%';
      uses.textContent = d.uses;
      rows.forEach(r => r.classList.toggle('is-sel', r.cells[0].textContent.trim() === t + ' in'));
    };
    const setT = radioGroup(tBtns, (b) => { t = b.dataset.t; render(); });
    radioGroup(cBtns, (b) => { c = b.dataset.c; render(); });
    rows.forEach(r => r.addEventListener('click', () => {
      const val = r.cells[0].textContent.trim().replace(' in', '');
      const btn = tBtns.find(b => b.dataset.t === val); if (btn) setT(btn);
    }));
    render();
  })();

  // ---- #7 stat cards that open an application panel ----
  document.querySelectorAll('a[data-open-app]').forEach(a => a.addEventListener('click', (e) => {
    const card = document.getElementById('app-card-' + a.dataset.openApp);
    if (!card) return;
    e.preventDefault();
    if (card.getAttribute('aria-expanded') !== 'true') card.click();
    card.scrollIntoView({ block: 'start', behavior: smooth() });
  }));

  // ---- #8 fire photo halves + badge explanations ----
  (function initHalves(){
    const box = document.querySelector('[data-halves]');
    if (!box) return;
    const halves = [...box.querySelectorAll('[data-half]')];
    halves.forEach(h => h.addEventListener('click', () => {
      const on = box.dataset.focus !== h.dataset.half;
      box.dataset.focus = on ? h.dataset.half : '';
      halves.forEach(x => x.setAttribute('aria-pressed', String(on && x === h)));
    }));
  })();
  (function initBadges(){
    const wrap = document.querySelector('[data-badges]');
    if (!wrap) return;
    const info = document.getElementById('badge-info');
    const btns = [...wrap.querySelectorAll('[data-info]')];
    btns.forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      btns.forEach(x => x.setAttribute('aria-expanded', String(open && x === b)));
      info.hidden = !open;
      info.querySelectorAll('[data-for]').forEach(p => { p.hidden = p.dataset.for !== b.dataset.info; });
    }));
  })();

  // ---- #9 / #19 filter chips ----
  document.querySelectorAll('[data-filter-for]').forEach(group => {
    const target = document.getElementById(group.dataset.filterFor);
    if (!target) return;
    const items = [...target.querySelectorAll('[data-cat]')];
    const btns = [...group.querySelectorAll('[data-filter]')];
    btns.forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.filter;
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      items.forEach(it => {
        const hide = f !== 'all' && it.dataset.cat !== f;
        const wasHidden = it.classList.contains('is-filtered-out');
        it.classList.toggle('is-filtered-out', hide);
        if (!hide && wasHidden) { it.classList.remove('just-shown'); void it.offsetWidth; it.classList.add('just-shown'); }
      });
    }));
  });

  // ---- job-site films: silent preview on hover/focus, player with sound on click ----
  (function initFilms(){
    const films = document.querySelectorAll('a[data-film]');
    if (!films.length) return;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // previews: only on real hover devices, never under reduced motion, and the
    // file isn't requested until someone actually points at the tile
    if (canHover && !prefersReduced) {
      films.forEach(a => {
        let v = null;
        const start = () => {
          if (!v) {
            v = document.createElement('video');
            v.className = 'fl-preview';
            v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
            v.setAttribute('aria-hidden', 'true');
            v.src = a.dataset.preview;
            a.insertBefore(v, a.querySelector('.fl-tag'));
          }
          a.classList.add('is-previewing');
          v.play().catch(() => {});
        };
        const stop = () => { a.classList.remove('is-previewing'); if (v) v.pause(); };
        a.addEventListener('mouseenter', start);
        a.addEventListener('mouseleave', stop);
        a.addEventListener('focus', start);
        a.addEventListener('blur', stop);
      });
    }

    if (typeof HTMLDialogElement === 'undefined') return;   // links still open the file directly
    const dlg = document.createElement('dialog');
    dlg.className = 'film-dialog';
    dlg.innerHTML = '<div class="fd-bar"><span class="fd-title"></span><button type="button" class="fd-close" aria-label="Close video">&times;</button></div><div class="fd-stage"><video controls playsinline preload="metadata"></video></div>';
    document.body.appendChild(dlg);
    const video = dlg.querySelector('video');
    const title = dlg.querySelector('.fd-title');
    let opener = null;
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.querySelector('.fd-close').addEventListener('click', close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    // stop and unload on any close (button, backdrop, Esc) so nothing keeps playing
    dlg.addEventListener('close', () => {
      video.pause(); video.removeAttribute('src'); video.load();
      if (opener) opener.focus({ preventScroll: true });
    });

    films.forEach(a => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      opener = a;
      films.forEach(f => { f.classList.remove('is-previewing'); const p = f.querySelector('.fl-preview'); if (p) p.pause(); });
      title.textContent = a.dataset.title;
      dlg.setAttribute('aria-label', a.dataset.title);
      dlg.style.setProperty('--ar', a.dataset.w + ' / ' + a.dataset.h);
      dlg.classList.toggle('is-portrait', +a.dataset.h > +a.dataset.w);
      video.poster = a.querySelector('.fl-poster').src;
      video.src = a.dataset.film;
      dlg.showModal();
      video.play().catch(() => {});   // if the browser blocks it, the controls are there
      track('Video play', { video: a.dataset.title });
    }));
  })();

  // ---- #11 on-site clip: plays in view, pauses out of view, button overrides ----
  document.querySelectorAll('[data-clip]').forEach(clip => {
    const v = clip.querySelector('video');
    const btn = clip.querySelector('.clip-btn');
    let userPaused = prefersReduced;
    const state = (playing) => { btn.dataset.state = playing ? 'playing' : 'paused'; btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video'); };
    const play = () => { v.play().then(() => state(true)).catch(() => state(false)); };
    btn.addEventListener('click', () => {
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); state(false); }
    });
    new IntersectionObserver((entries) => entries.forEach(e => {
      if (e.isIntersecting && !userPaused) play();
      else if (!e.isIntersecting && !v.paused) { v.pause(); state(false); }
    }), { threshold: 0.5 }).observe(clip);
  });

  // ---- #16 on-this-page menu with the current section highlighted ----
  (function initPageMenu(){
    const menu = document.querySelector('.page-menu');
    if (!menu) return;
    const links = [...menu.querySelectorAll('a')];
    const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const offset = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72) + menu.offsetHeight + 16;
    const setPad = () => { document.documentElement.style.scrollPaddingTop = offset() + 'px'; };
    setPad(); window.addEventListener('resize', setPad);
    let ticking = false;
    const spy = () => {
      ticking = false;
      const line = offset() + 40;
      let cur = null;
      targets.forEach((t, i) => { if (t.getBoundingClientRect().top <= line) cur = i; });
      links.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (cur !== null) {
        const a = links[cur], ul = a.parentElement.parentElement;
        const l = a.offsetLeft, r = l + a.offsetWidth;
        if (l < ul.scrollLeft || r > ul.scrollLeft + ul.clientWidth) ul.scrollTo({ left: l - 16, behavior: smooth() });
      }
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  })();

  // ---- #13 five-layer panel ----
  (function initLayers(){
    const fig = document.querySelector('[data-fl]');
    if (!fig) return;
    const btns = [...document.querySelectorAll('[data-fl-list] [data-layer]')];
    const select = (layer) => {
      const on = fig.dataset.sel !== layer;
      if (on) fig.dataset.sel = layer; else delete fig.dataset.sel;
      btns.forEach(b => b.setAttribute('aria-pressed', String(on && b.dataset.layer === layer)));
    };
    btns.forEach(b => b.addEventListener('click', () => select(b.dataset.layer)));
    fig.querySelectorAll('.fl-layer').forEach(g => g.addEventListener('click', () => select(g.dataset.layer)));
  })();

  // ---- #15 chase steps light up their spot ----
  (function initPins(){
    const steps = document.querySelector('[data-pins-steps]');
    const img = document.querySelector('[data-pins]');
    if (!steps || !img) return;
    const btns = [...steps.querySelectorAll('[data-pin]')];
    const spots = [...img.querySelectorAll('[data-spot]')];
    const set = (n) => {
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pin === n)));
      spots.forEach(s => s.classList.toggle('on', s.dataset.spot === n));
    };
    btns.forEach(b => b.addEventListener('click', () => set(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.pin)));
    set('1');
  })();

  // ---- #17 floor system: lift a layer, rebuild the stack ----
  (function initStack(){
    const fig = document.querySelector('.pk-fig');
    if (!fig) return;
    const layers = [...fig.querySelectorAll('.pk-layer')];          // index 0 = layer 1 (bottom)
    const btns = [...fig.querySelectorAll('[data-lift]')];
    btns.forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.lift;
      const on = b.getAttribute('aria-pressed') !== 'true';
      btns.forEach(x => x.setAttribute('aria-pressed', String(on && x === b)));
      layers.forEach((g, i) => g.classList.toggle('lifted', on && i === n - 1));
      if (on) fig.dataset.lift = n; else delete fig.dataset.lift;
    }));
    const rebuild = fig.querySelector('[data-rebuild]');
    if (rebuild) rebuild.addEventListener('click', () => {
      btns.forEach(x => x.setAttribute('aria-pressed', 'false'));
      layers.forEach(g => g.classList.remove('lifted'));
      delete fig.dataset.lift;
      fig.classList.remove('in'); void fig.offsetWidth; fig.classList.add('in');
    });
  })();

  // ---- #18 finished / structure view ----
  (function initXrayView(){
    const xray = document.querySelector('.xray');
    const btns = [...document.querySelectorAll('.xr-view [data-view]')];
    if (!xray || !btns.length) return;
    btns.forEach(b => b.addEventListener('click', () => {
      xray.dataset.view = b.dataset.view;
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
  })();

  // ---- #20 cost calculator ----
  (function initCalc(){
    const calc = document.querySelector('[data-calc]');
    if (!calc) return;
    // brochure example: 1,500 sq ft home — $10,600 build saving, $1,400 a year energy saving
    const BASE = 1500, BUILD = 10600, ENERGY = 1400;
    const money = (n) => '$' + (Math.round(n / 100) * 100).toLocaleString('en-CA');
    const out = (k) => calc.querySelector(`[data-o="${k}"]`);
    const size = calc.querySelector('[data-in="size"]'), years = calc.querySelector('[data-in="years"]');
    const render = () => {
      const k = +size.value / BASE, y = +years.value;
      const build = BUILD * k, energy = ENERGY * k * y;
      out('size').textContent = (+size.value).toLocaleString('en-CA') + ' sq ft';
      out('years').textContent = y + (y === 1 ? ' year' : ' years');
      out('build').textContent = money(build);
      out('energy').textContent = money(energy);
      out('total').textContent = money(build + energy);
    };
    size.addEventListener('input', render); years.addEventListener('input', render);
    render();
  })();

  // ---- #21 frost wall vs concrete race ----
  (function initRace(){
    const race = document.querySelector('[data-race]');
    if (!race) return;
    const bars = [...race.querySelectorAll('.race-track i')];
    const ends = [...race.querySelectorAll('.race-end')];
    const day = race.querySelector('[data-race-day]');
    const MAX = 28, DURATION = 3200;
    let raf = null;
    const paint = (d) => {
      day.textContent = Math.min(MAX, Math.floor(d));
      bars.forEach((b, i) => {
        const days = +b.dataset.days;
        b.style.width = (Math.min(d, days) / MAX * 100) + '%';
        ends[i].classList.toggle('done', d >= days);
      });
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (prefersReduced) { paint(MAX); return; }
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / DURATION, 1);
        paint(p * MAX);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    paint(0);
    race.querySelector('[data-race-replay]').addEventListener('click', run);
    new IntersectionObserver((entries, obs) => {
      if (entries.some(e => e.isIntersecting)) { run(); obs.disconnect(); }
    }, { threshold: 0.5 }).observe(race);
  })();

  // ---- #24 back to top ----
  (function initToTop(){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    btn.tabIndex = -1;
    document.body.appendChild(btn);
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: smooth() });
      const skip = document.querySelector('.logo'); if (skip) skip.focus({ preventScroll: true });
    });
    let ticking = false;
    const check = () => {
      ticking = false;
      const show = window.scrollY > window.innerHeight * 1.5;
      btn.classList.toggle('show', show);
      btn.tabIndex = show ? 0 : -1;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    check();
  })();


// ---- diagram upgrades ----

  (function(){
    const fig=document.querySelector('[data-fl]'); if(!fig) return;
    const tg=fig.querySelector('[data-fl-toggle]');
    const btns=[...document.querySelectorAll('[data-fl-list] [data-layer]')];
    const set=p=>{ if(p){fig.dataset.pressed='';delete fig.dataset.sel;btns.forEach(b=>b.setAttribute('aria-pressed','false'));} else delete fig.dataset.pressed;
      tg.textContent=p?'Exploded':'Pressed'; tg.setAttribute('aria-label',p?'Show exploded layers':'Show pressed panel'); };
    tg.textContent='Pressed';
    tg.addEventListener('click',()=>set(!('pressed' in fig.dataset)));
    // tapping a layer (existing behaviour) explodes the panel first
    const unpress=()=>{ if('pressed' in fig.dataset) set(false); };
    btns.forEach(b=>b.addEventListener('click',unpress,true));
    fig.querySelectorAll('.fl-layer').forEach(g=>g.addEventListener('click',unpress,true));
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce){ set(true); return; }
    const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); setTimeout(()=>set(true),700); } },{threshold:.55});
    io.observe(fig);
  })();

  (function(){
    const fig=document.querySelector('.mez-fig'); if(!fig) return;
    // each bolt lights as the ledger passes it (ledger runs 48..528 over 2s after .3s delay)
    fig.querySelectorAll('.mz-bolt').forEach(b=>{ const t=(+b.getAttribute('cx')-48)/480; b.style.transitionDelay=(0.3+t*2*0.92)+'s'; });
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nums=[...fig.querySelectorAll('.mz-n')];
    nums.forEach(n=>n.textContent='0');
    const run=()=>{ nums.forEach(n=>{ const row=n.closest('.mz-row'); [...row.querySelectorAll('.mz-bolt')].forEach((b,i)=>{
      setTimeout(()=>{ n.textContent=String(i+1); }, parseFloat(b.style.transitionDelay)*1000+120); }); }); };
    const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); run(); } },{threshold:.4});
    io.observe(fig);
  })();

// ---- mezzanine v2: count the attachment points as they light up, with replay ----
(function(){
  const fig = document.querySelector('.mez-fig.mzx'); if (!fig) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [...fig.querySelectorAll('.mzx-card')];
  let timers = [];
  const count = () => {
    timers.forEach(clearTimeout); timers = [];
    cards.forEach(card => {
      const el = card.querySelector('.mzx-count'); const to = +el.dataset.to;
      const step = parseFloat(getComputedStyle(card).getPropertyValue('--step')) || 0.2;
      el.textContent = '0';
      for (let i = 0; i < to; i++) timers.push(setTimeout(() => { el.textContent = String(i + 1); }, (2.7 + i * step) * 1000 + 200));
    });
  };
  if (reduce) return;
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); count(); } }, { threshold: 0.25 });
  io.observe(fig);
  const btn = fig.querySelector('.mzx-replay');
  if (btn) btn.addEventListener('click', () => {
    fig.classList.add('rewind'); void fig.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => { fig.classList.remove('rewind'); count(); }));
  });
})();
