/* Mobimint â€” interaction & motion layer (v2: performance-safe, WordPress build)
   GSAP 3 (ScrollTrigger + SplitText) + Lenis (top-level desktop only).
   Reveals run on IntersectionObserver so content can never stay hidden,
   even if images load late or a library fails. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const hasGsap = !!(G && ST);
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const done = () => root.classList.add('loaded');

  /* ---------------- header: hide on scroll down (rAF-throttled) ---------------- */
  const hdr = $('.hdr');
  let lastY = 0, ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      if (hdr) {
        hdr.classList.toggle('scrolled', y > 40);
        hdr.classList.toggle('hide', y > 300 && y > lastY + 2 && !document.body.classList.contains('menu-open'));
        if (y < lastY - 2) hdr.classList.remove('hide');
      }
      lastY = y; ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile menu ---------------- */
  const mnav = $('.mnav');
  if (mnav) $$('[data-menu]').forEach(b => b.addEventListener('click', () => {
    const open = !mnav.classList.contains('open');
    mnav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    $$('.burger').forEach(x => x.setAttribute('aria-expanded', open));
  }));

  /* ---------------- FAQ ---------------- */
  $$('.qa').forEach(qa => {
    const a = $('.a', qa);
    if (qa.classList.contains('open')) a.style.height = 'auto';
    $('button', qa).addEventListener('click', () => {
      const open = !qa.classList.contains('open');
      $$('.qa.open').forEach(o => o !== qa && toggleQa(o, false));
      toggleQa(qa, open);
    });
  });
  function toggleQa(qa, open) {
    const a = $('.a', qa);
    qa.classList.toggle('open', open);
    $('button', qa).setAttribute('aria-expanded', open);
    if (hasGsap && !reduce) {
      G.fromTo(a, { height: a.offsetHeight }, { height: open ? 'auto' : 0, duration: .55, ease: 'power3.inOut', onComplete: refresh });
      if (open) G.from($('p', a), { y: 12, opacity: 0, duration: .5, delay: .12, ease: 'power3.out' });
    } else a.style.height = open ? 'auto' : '0';
  }

  /* ---------------- form ---------------- */
  $$('form.form').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const ok = $('.ok:not(.err)', f), btn = $('button[type=submit]', f);
    $$('.ok.err', f).forEach(n => n.remove());
    $$('.is-invalid', f).forEach(n => n.classList.remove('is-invalid'));
    const show = (msg, bad) => { ok.textContent = msg; ok.classList.toggle('err', !!bad); ok.style.display = 'block'; };
    const email = f.elements.email, name = f.elements.name;
    if (!name.value.trim()) { name.classList.add('is-invalid'); name.focus(); return show('Please enter your name.', true); }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) { email.classList.add('is-invalid'); email.focus(); return show('Please enter a valid email address.', true); }
    btn.disabled = true;
    try {
      const res = await fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f), credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) { show(data.message || ok.dataset.success); f.reset(); }
      else {
        Object.keys(data.errors || {}).forEach(k => f.elements[k] && f.elements[k].classList.add('is-invalid'));
        show(data.message || 'Sorry, something went wrong. Please try again.', true);
      }
    } catch (err) { show('Network error - please try again or email us directly.', true); }
    btn.disabled = false;
  }));

  /* ---------------- drag rails + DRAG cursor ---------------- */
  const cur = $('.dragcur');
  let curOn = false;
  $$('.rail').forEach(rail => {
    let down = false, sx = 0, sl = 0, v = 0, lx = 0, raf, moved = 0;
    rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && cur) { cur.classList.add('on'); curOn = true; root.classList.add('on-rail'); } });
    rail.addEventListener('pointerleave', () => { cur && cur.classList.remove('on', 'down'); curOn = false; down = false; root.classList.remove('on-rail'); });
    rail.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = 0; sx = lx = e.clientX; sl = rail.scrollLeft; v = 0; cancelAnimationFrame(raf); cur && cur.classList.add('down');
    });
    addEventListener('pointerup', () => {
      if (!down) return; down = false; cur && cur.classList.remove('down');
      const glide = () => { rail.scrollLeft -= v; v *= .92; if (Math.abs(v) > .5) raf = requestAnimationFrame(glide); };
      glide();
    });
    rail.addEventListener('pointermove', e => {
      if (!down) return; moved += Math.abs(e.clientX - lx);
      rail.scrollLeft = sl - (e.clientX - sx); v = e.clientX - lx; lx = e.clientX;
    });
    rail.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }, true);
    rail.addEventListener('dragstart', e => e.preventDefault());
  });

  /* ---------------- custom cursor (desktop) ---------------- */
  if (fine && !reduce) {
    const dot = document.createElement('div'); dot.className = 'cur-dot';
    const ring = document.createElement('div'); ring.className = 'cur-ring';
    document.body.append(dot, ring);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, cx = mx, cy = my, moving = false;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!moving) { moving = true; requestAnimationFrame(loop); } }, { passive: true });
    function loop() {
      rx += (mx - rx) * .2; ry += (my - ry) * .2; cx += (mx - cx) * .25; cy += (my - cy) * .25;
      dot.style.transform = `translate(${mx}px,${my}px)`;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      if (cur && curOn) cur.style.translate = `${cx}px ${cy}px`;
      if (Math.abs(mx - rx) + Math.abs(my - ry) > .3) requestAnimationFrame(loop); else moving = false;
    }
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a,button,input,select,textarea,.qa');
      ring.classList.toggle('big', !!t);
    });
    document.addEventListener('mouseleave', () => root.classList.add('cur-out'));
    document.addEventListener('mouseenter', () => root.classList.remove('cur-out'));
  }

  /* ---------------- page transition ---------------- */
  let veil = $('.veil');
  if (!veil) { veil = document.createElement('div'); veil.className = 'veil'; veil.innerHTML = '<div class="vl-p"></div>'; document.body.appendChild(veil); }
  // arrival wipe is pure CSS (html.mm-arrive); release it so the panel can be reused for the next click
  if (root.classList.contains('mm-arrive')) setTimeout(() => root.classList.remove('mm-arrive'), 1000);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href || a.closest('#wpadminbar') || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || (/^https?:/.test(href) && a.origin !== location.origin) || /\/wp-(admin|login)/.test(href)) return;
    if (a.pathname === location.pathname && a.hash) return;
    if (reduce) return;
    // let the browser navigate natively (works in sandboxed frames); just play the wipe
    try { sessionStorage.setItem('mm-nav', '1'); } catch (err) { }
    veil.classList.add('in');
    setTimeout(() => veil.classList.remove('in'), 1500);
  });
  addEventListener('pageshow', () => veil.classList.remove('in'));

  /* ---------------- no GSAP: show everything, stop ---------------- */
  if (!hasGsap || reduce) {
    root.classList.remove('js'); done();
    $$('.st').forEach(s => s.classList.add('on'));
    return;
  }

  G.registerPlugin(ST);
  const hasSplit = !!window.SplitText;
  if (hasSplit) G.registerPlugin(SplitText);
  G.config({ force3D: true });
  ST.config({ ignoreMobileResize: true, limitCallbacks: true });

  /* ---------------- smooth scroll: only top-level desktop window ---------------- */
  let lenis = null;
  const topLevel = (() => { try { return window.top === window.self; } catch (e) { return false; } })();
  if (window.mmSmooth === true && window.Lenis && fine && topLevel) { // [mm-perf] native scrolling by default
    lenis = new Lenis({ lerp: .12, wheelMultiplier: 1, smoothWheel: true, syncTouch: false }); window.mmLenis = lenis;
    lenis.on('scroll', ST.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(500, 33);
    root.classList.add('lenis');
    $$('.mnav, .drop').forEach(el => el.setAttribute('data-lenis-prevent', '')); // [mm-fix] rails no longer opt out of Lenis: mixing native + smooth scroll made the page 'stick' over card rails.
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t, { offset: -80, duration: 1.2 }) : scrollTo({ top: t.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' });
  }));

  /* refresh scroll positions as images load (prevents stale triggers) */
  let rt;
  // [mm-fix] never recalculate triggers mid-scroll (caused hitches); wait until the page is idle.
  function refresh() { clearTimeout(rt); rt = setTimeout(() => { if (typeof lenis !== 'undefined' && lenis && lenis.isScrolling) return refresh(); (window.requestIdleCallback || setTimeout)(() => ST.refresh()); }, 300); }
  $$('img:not([width]):not([height])').forEach(img => { if (!img.complete) img.addEventListener('load', refresh, { once: true }); }); // [mm-fix] sized images can't shift layout, so they don't need a refresh
  addEventListener('load', refresh);
  if (window.ResizeObserver) { let h = 0; new ResizeObserver(() => { const n = document.body.scrollHeight; if (Math.abs(n - h) > 50) { h = n; refresh(); } }).observe(document.body); }

  /* progress bar */
  G.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  /* ---------------- intro: loader once per session ---------------- */
  let seen = false;
  try { seen = sessionStorage.getItem('mm-seen') === '1'; sessionStorage.setItem('mm-seen', '1'); } catch (e) { }
  const intro = G.timeline({ defaults: { ease: 'expo.out' } });
  if (!seen) intro.timeScale(2.5); // [mm-perf2] first-visit loader ~2.6s -> ~1s
  const loader = $('.loader');
  if (loader && !seen) {
    const pctEl = $('.ld-pct span'), pct = { v: 0 };
    intro.from('.ld-mark', { scale: .5, rotate: -14, opacity: 0, duration: .7, ease: 'back.out(1.7)' })
      .from('.ld-mark .bar', { scaleY: 0, duration: .5, stagger: .08, ease: 'power3.out' }, '<.1')
      .from('.ld-word span', { yPercent: 115, duration: .8, stagger: .045 }, '-=.45')
      .from('.ld-bar, .ld-pct', { opacity: 0, y: 8, duration: .5 }, '-=.6')
      .to('.ld-bar i', { scaleX: 1, duration: 1, ease: 'power2.inOut' }, '-=.45')
      .to(pct, { v: 100, duration: 1, ease: 'power2.inOut', onUpdate: () => { if (pctEl) pctEl.textContent = Math.round(pct.v); } }, '<')
      .to('.ld-in', { y: -26, opacity: 0, duration: .45, ease: 'power2.in' }, '+=.08')
      .fromTo(loader,
        { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)' },
        { clipPath: 'inset(0% 0% 100% 0% round 0px 0px 50% 50%)', duration: .85, ease: 'expo.inOut' }, '-=.2')
      .add(done);
  } else { done(); }

  intro.from('.hdr .logo .bar', { scaleY: 0, stagger: .08, duration: .8 }, loader && !seen ? '-=.4' : .1)
    .from('.hdr .nav > div, .hdr .hdr-cta', { y: -18, opacity: 0, stagger: .05, duration: .8 }, '<');

  function words(el) {
    if (!hasSplit) return [el];
    const s = SplitText.create(el, { type: 'lines,words', mask: 'lines' });
    return s.words;
  }

  const hero = $('.hero');
  if (hero) {
    const ht = $('[data-hero-title]', hero);
    if (ht) intro.from(words(ht), { yPercent: 120, rotate: 6, duration: 1.1, stagger: .045 }, '-=.5');
    intro.from($$('[data-hero]', hero), { y: 28, opacity: 0, duration: .9, stagger: .07 }, '-=.85')
      .from('.hero-bg i', { opacity: 0, x: i => (i < 2 ? -140 : 140), duration: 1.6, stagger: .1 }, .3)
      .from('.badge', { scale: 0, rotate: -180, duration: 1.2 }, '-=1.1');
    $$('.hero-bg i').forEach((p, i) => G.to(p, { y: i % 2 ? 26 : -26, duration: 4 + i, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    const glow = $('.hero-bg .glow');
    if (glow && fine) {
      const gx = G.quickTo(glow, 'x', { duration: 1.2, ease: 'power3' }), gy = G.quickTo(glow, 'y', { duration: 1.2, ease: 'power3' });
      hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); gx(e.clientX - r.left - 260); gy(e.clientY - r.top - 260); });
    }
    G.to('.hero-in', { yPercent: 14, opacity: .25, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------------- IntersectionObserver-driven reveals ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (!en.isIntersecting) return; io.unobserve(en.target); play(en.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });

  const queue = new Map(); let qTimer;
  function play(el) {
    const kind = el.dataset.anim;
    if (kind === 'split') return G.from(words(el), { yPercent: 115, rotate: 4, duration: 1, stagger: .035, ease: 'expo.out' });
    if (kind === 'img') {
      const img = $('img', el) || el;
      G.timeline().to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut' }).from(img, { scale: 1.35, duration: 1.6, ease: 'expo.out' }, '<.1');
      return;
    }
    if (kind === 'card') { batch(el, { y: 70, rotateX: -14, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%' }); return; }
    if (kind === 'tag') { scramble(el); return; }
    if (kind === 'count') return count(el);
    batch(el, { y: 36, opacity: 0 });
  }
  // stagger elements that enter in the same frame
  function batch(el, from) {
    const key = JSON.stringify(from);
    if (!queue.has(key)) queue.set(key, { from, els: [] });
    queue.get(key).els.push(el);
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      queue.forEach(({ from, els }) => G.fromTo(els, from, { y: 0, rotateX: 0, opacity: 1, duration: 1, stagger: .08, ease: 'expo.out', clearProps: 'transform' }));
      queue.clear();
    }, 30);
  }
  function count(el) {
    const end = parseFloat(el.dataset.count), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const o = { v: 0 };
    G.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => el.textContent = pre + Math.round(o.v) + suf });
  }
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function scramble(el) {
    const node = [...el.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const final = node.textContent; let f = 0; const total = 18;
    G.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5 });
    const tick = () => {
      f++;
      node.textContent = final.split('').map((c, i) => (c === ' ' || i < (f / total) * final.length) ? c : CH[(Math.random() * CH.length) | 0]).join('');
      if (f < total) requestAnimationFrame(tick); else node.textContent = final;
    };
    tick();
  }

  // tag elements
  $$('[data-split]').forEach(el => { el.dataset.anim = 'split'; io.observe(el); });
  // [mm-fix] Chrome's IntersectionObserver ignores fully clip-path'd targets, so observe the unclipped wrapper and reveal its [data-img] children.
  const ioImg = new IntersectionObserver(entries => {
    entries.forEach(en => { if (!en.isIntersecting) return; ioImg.unobserve(en.target); (en.target._mmImgs || []).forEach(play); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  $$('[data-img]').forEach(el => { if (!el.closest('.hero')) { el.dataset.anim = 'img'; const w = el.parentElement; if (!w._mmImgs) { w._mmImgs = []; ioImg.observe(w); } w._mmImgs.push(el); } else el.style.clipPath = 'none'; });
  $$('.tag[data-r], .eyebrow[data-r]').forEach(el => { el.dataset.anim = 'tag'; });
  $$('.dcard, .mc, .wcard4, .wcardw, .step, .c6, .sg, .stat').forEach(el => { if (el.hasAttribute('data-r')) el.dataset.anim = 'card'; });
  $$('[data-r]').forEach(el => { if (!el.closest('.hero')) io.observe(el); else el.style.opacity = ''; });
  $$('[data-count]').forEach(el => { if (!el.closest('.hero')) { el.dataset.anim = 'count'; io.observe(el); } else count(el); });
  // wcards / rails: fade+slide children
  $$('.rail').forEach(r => { [...r.children].forEach(c => { c.setAttribute('data-r', ''); io.observe(c); }); });

  // safety net: anything still hidden after 4s gets shown
  setTimeout(() => $$('[data-r]').forEach(el => { if (getComputedStyle(el).opacity === '0' && el.getBoundingClientRect().top < innerHeight) G.to(el, { opacity: 1, y: 0, duration: .4 }); }), 4000);

  /* ---------------- scroll-linked effects (transform-only) ---------------- */
  $$('[data-speed]').forEach(el => {
    const s = parseFloat(el.dataset.speed);
    G.fromTo(el, { y: -50 * s }, { y: 50 * s, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.g-row').forEach((row, i) => G.fromTo(row, { x: i ? -240 : 0 }, { x: i ? 0 : -240, ease: 'none', scrollTrigger: { trigger: '.gallery', start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.words div').forEach((w, i) => {
    const a = w.closest('.big') ? .3 : 1;
    G.fromTo(w, { xPercent: (i % 2 ? 10 : -10) * a }, { xPercent: (i % 2 ? -12 : 6) * a, ease: 'none', scrollTrigger: { trigger: w.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // parallax inside duo / collage images
  $$('.duo img, .coll img, .ilus img').forEach(img => G.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // testimonial stack
  const tcards = $$('.tcard');
  if (innerWidth > 900) tcards.forEach((c, i) => {
    if (i === tcards.length - 1) return;
    G.to(c, { scale: .92, opacity: .5, ease: 'none', scrollTrigger: { trigger: tcards[i + 1], start: 'top 85%', end: 'top 120px', scrub: true } });
  });
  // highlighter marks
  $$('.mark').forEach(m => G.fromTo(m, { '--mx': 0 }, { '--mx': 1, duration: .9, ease: 'expo.inOut', scrollTrigger: { trigger: m, start: 'top 88%', once: true } }));
  // ecosystem
  if ($('.eco')) {
    G.timeline({ scrollTrigger: { trigger: '.eco', start: 'top 80%', once: true } })
      .from('.eco > div', { scale: 0, duration: 1, stagger: .2, ease: 'back.out(1.4)' })
      .from('.eco .ar', { scaleX: 0, transformOrigin: 'left center', duration: .5, stagger: .2 }, '-=.6');
  }
  $$('.prod .dev').forEach(d => G.fromTo(d, { yPercent: 16 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: d.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  if ($('.bigword')) G.from('.bigword span', { yPercent: 100, duration: 1.1, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: '.bigword', start: 'top 98%', once: true } });
  // timelines
  $$('.steps2').forEach(w => {
    const fill = $('.fill', w);
    if (fill) G.to(fill, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: w, start: 'top 60%', end: 'bottom 60%', scrub: true } });
    $$('.st', w).forEach(s => ST.create({ trigger: s, start: 'top 62%', onEnter: () => s.classList.add('on'), onLeaveBack: () => s.classList.remove('on') }));
  });
  // ticker: speeds up + skews with scroll velocity
  $$('.ticker-in').forEach(t => {
    const tw = G.to(t, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    ST.create({ trigger: t, start: 'top bottom', end: 'bottom top', onUpdate: self => {
      const v = Math.min(Math.abs(self.getVelocity()) / 400, 5);
      G.to(tw, { timeScale: (self.direction > 0 ? 1 : -1) * (1 + v), duration: .3, overwrite: true });
      G.to(t, { skewX: G.utils.clamp(-8, 8, self.getVelocity() / -300), duration: .4, overwrite: 'auto' });
    } });
  });

  /* ---------------- hover micro-interactions (desktop only) ---------------- */
  if (fine) {
    $$('.btn, .badge, .soc a').forEach(b => {
      const xTo = G.quickTo(b, 'x', { duration: .45, ease: 'power3' }), yTo = G.quickTo(b, 'y', { duration: .45, ease: 'power3' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .25); yTo((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
    $$('.dcard, .wcard4, .wcardw, .step, .mc').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
        G.to(c, { rotationY: ((e.clientX - r.left) / r.width - .5) * 5, rotationX: -((e.clientY - r.top) / r.height - .5) * 5, transformPerspective: 1000, duration: .5, overwrite: 'auto' });
      });
      c.addEventListener('pointerleave', () => G.to(c, { rotationX: 0, rotationY: 0, duration: .6, overwrite: 'auto' }));
    });
    // image cards: inner image follows cursor slightly
    $$('.wcard .im, .gcard .im, .icard .im, .post .im').forEach(im => {
      const img = $('img', im);
      im.addEventListener('pointermove', e => { const r = im.getBoundingClientRect(); G.to(img, { x: ((e.clientX - r.left) / r.width - .5) * -16, y: ((e.clientY - r.top) / r.height - .5) * -16, duration: .6, overwrite: 'auto' }); });
      im.addEventListener('pointerleave', () => G.to(img, { x: 0, y: 0, duration: .6 }));
    });
  }
})();


/* [mm-fix] Lazy videos: nothing downloads until a video is near the viewport, it plays only while
   visible, and it is skipped entirely on Save-Data / 2G / reduced-motion (the poster stays). */
(() => {
  const vids = document.querySelectorAll('video[data-lazy-video]');
  if (!vids.length || !('IntersectionObserver' in window)) return;
  const c = navigator.connection || {};
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // [mm-perf] decoding many videos at once made scrolling stutter: play only the most visible few.
  const MAX = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? 2 : 4;
  const seen = new Map();
  let qd = false;
  const pick = () => { qd = false;
    const ranked = [...seen.entries()].filter(([, r]) => r >= .3).sort((a, b) => b[1] - a[1]).slice(0, MAX).map(([el]) => el);
    vids.forEach(el => {
      if (ranked.includes(el)) { if (el.paused && el.getAttribute('src')) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } }
      else if (!el.paused) el.pause();
    });
  };
  // [mm-perf2] videos start loading only after the first real interaction (scroll / touch / key / mouse)
  let mmAct = false;
  const mmArm = () => { if (mmAct) return; mmAct = true; vids.forEach(v => { if (seen.has(v) && !v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; v.preload = 'metadata'; v.load(); } }); if (!qd) { qd = true; requestAnimationFrame(pick); } };
  ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown', 'mousemove'].forEach(ev => addEventListener(ev, mmArm, { once: true, passive: true }));
  const vio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const el = en.target;
      if (en.isIntersecting && mmAct && !el.getAttribute('src')) { el.src = el.dataset.src; el.preload = 'metadata'; el.load(); }
      const r = en.isIntersecting ? en.intersectionRect.width * en.intersectionRect.height / Math.max(1, en.boundingClientRect.width * en.boundingClientRect.height) : 0;
      if (r > 0) seen.set(el, r); else seen.delete(el);
    });
    if (!qd) { qd = true; requestAnimationFrame(pick); }
  }, { rootMargin: '150px 0px', threshold: [0, .3, .6, 1] });
  vids.forEach(v => vio.observe(v));
})();

/* [mm-fix] Testimonial videos: the file is only requested when the visitor presses play. */
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-tvideo]');
  if (!a) return;
  e.preventDefault();
  const box = document.createElement('div');
  box.className = a.className + ' is-playing';
  const v = document.createElement('video');
  v.src = a.dataset.tvideo;
  v.controls = true; v.autoplay = true; v.playsInline = true;
  v.setAttribute('controlslist', 'nodownload');
  box.appendChild(v);
  a.replaceWith(box);
  const p = v.play(); if (p && p.catch) p.catch(() => {});
});


/* [mm-fix] submenu scroll-spy: highlight only the in-page section you are viewing. */
(function () {
	var here = location.pathname.replace(/\/+$/, '');
	var links = [].slice.call(document.querySelectorAll('.nav .drop a[href*="#"], .mnav a[href*="#"]')).filter(function (a) {
		try { var u = new URL(a.href); return u.pathname.replace(/\/+$/, '') === here && u.hash.length > 1; } catch (e) { return false; }
	});
	if (!links.length || !('IntersectionObserver' in window)) return;
	var map = {};
	links.forEach(function (a) {
		var id = decodeURIComponent(new URL(a.href).hash.slice(1));
		var el = document.getElementById(id);
		if (el) (map[id] = map[id] || { el: el, links: [] }).links.push(a);
	});
	var ids = Object.keys(map);
	if (!ids.length) return;
	var vis = {};
	function paint() {
		var best = null;
		ids.forEach(function (id) { if (vis[id] && (!best || map[id].el.getBoundingClientRect().top < map[best].el.getBoundingClientRect().top)) best = id; });
		ids.forEach(function (id) { map[id].links.forEach(function (a) { a.classList.toggle('on', id === best); }); });
	}
	var io = new IntersectionObserver(function (es) {
		es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
		paint();
	}, { rootMargin: '-35% 0px -55% 0px' });
	ids.forEach(function (id) { io.observe(map[id].el); });
})();


/* [mm-rfq] Request-for-quotation popup: open/close, steps, validation, AJAX submit. */
(function () {
	var m = document.getElementById('request-for-quotation');
	if (!m) return;
	var f = m.querySelector('.rfq-form'), done = m.querySelector('.rfq-done'), err = m.querySelector('.rfq-err');
	var pages = [].slice.call(m.querySelectorAll('.rfq-pg')), steps = [].slice.call(m.querySelectorAll('.rfq-steps li'));
	var HASH = '#request-for-quotation', cur = 0, lastFocus = null;
	function go(i) {
		cur = i;
		pages.forEach(function (p, n) { p.classList.toggle('on', n === i); });
		steps.forEach(function (s, n) { s.classList.toggle('on', n === i); s.classList.toggle('done', n < i); });
		err.textContent = '';
		var first = pages[i].querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox])');
		if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
		m.scrollTop = 0;
	}
	function open() {
		if (!m.hidden) return;
		lastFocus = document.activeElement;
		m.hidden = false;
		document.documentElement.classList.add('rfq-open');
		if (window.mmLenis) window.mmLenis.stop();
		if (location.hash !== HASH) history.pushState({ rfq: 1 }, '', HASH);
		go(cur);
	}
	function close(fromPop) {
		if (m.hidden) return;
		m.hidden = true;
		document.documentElement.classList.remove('rfq-open');
		if (window.mmLenis) window.mmLenis.start();
		if (!fromPop && location.hash === HASH) history.replaceState(null, '', location.pathname + location.search);
		if (!done.hidden) { done.hidden = true; f.hidden = false; f.reset(); go(0); }
		if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
	}
	function valid(pg) {
		var bad = null;
		[].slice.call(pg.querySelectorAll('input')).forEach(function (el) {
			el.classList.remove('is-invalid');
			var ok = el.type === 'radio' ? !el.required || !!pg.querySelector('input[name="' + el.name + '"]:checked') : el.checkValidity();
			if (el.type === 'url' && el.value && !/^https?:\/\//i.test(el.value)) { el.value = 'https://' + el.value.trim(); ok = el.checkValidity(); }
			if (!ok) { el.classList.add('is-invalid'); bad = bad || el; }
		});
		if (bad) {
			var lbl = bad.closest('.rfq-f, .rfq-cards, .rfq-agree');
			err.textContent = bad.type === 'radio' ? 'Please choose an option to continue.' : bad.type === 'checkbox' ? 'Please agree to be contacted.' : 'Please check the highlighted field.';
			(bad.type === 'radio' ? bad.parentNode.querySelector('span') || bad : bad).focus && bad.focus({ preventScroll: true });
			return false;
		}
		return true;
	}
	document.addEventListener('click', function (e) {
		var t = e.target.closest('a[href$="' + HASH + '"], [data-rfq]');
		if (t) { e.preventDefault(); e.stopImmediatePropagation(); open(); return; }
		if (m.hidden) return;
		if (e.target.closest('[data-rfq-close]')) { e.preventDefault(); close(); }
		else if (e.target.closest('[data-rfq-next]')) { e.preventDefault(); if (valid(pages[cur])) go(Math.min(cur + 1, pages.length - 1)); }
		else if (e.target.closest('[data-rfq-back]')) { e.preventDefault(); go(Math.max(cur - 1, 0)); }
	}, true);
	m.addEventListener('change', function (e) { if (e.target.classList) e.target.classList.remove('is-invalid'); if (e.target.type === 'radio') [].slice.call(m.querySelectorAll('input[name="' + e.target.name + '"]')).forEach(function (r) { r.classList.remove('is-invalid'); }); });
	document.addEventListener('keydown', function (e) {
		if (m.hidden) return;
		if (e.key === 'Escape') close();
		if (e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < pages.length - 1) { e.preventDefault(); if (valid(pages[cur])) go(cur + 1); }
	});
	window.addEventListener('popstate', function () { if (location.hash === HASH) open(); else close(true); });
	f.addEventListener('submit', function (e) {
		e.preventDefault();
		if (!valid(pages[cur])) return;
		var btn = f.querySelector('button[type=submit]');
		btn.disabled = true; err.textContent = '';
		fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f), credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } })
			.then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && d.ok, d: d }; }); })
			.then(function (res) {
				if (res.ok) { f.hidden = true; done.hidden = false; steps.forEach(function (s) { s.classList.remove('on'); s.classList.add('done'); }); }
				else {
					Object.keys(res.d.errors || {}).forEach(function (k) { var el = f.elements[k]; if (el) (el.length ? el[0] : el).classList.add('is-invalid'); });
					err.textContent = res.d.message || 'Sorry, something went wrong. Please try again.';
				}
			})
			.catch(function () { err.textContent = 'Network error - please try again or email us directly.'; })
			.then(function () { btn.disabled = false; });
	});
	if (location.hash === HASH) open();
})();


/* [mm-fix] mobile submenus: accordion (one open at a time), current section opens by default. */
(function () {
	var nav = document.getElementById('mnav');
	if (!nav) return;
	var groups = [].slice.call(nav.querySelectorAll('.mgrp'));
	function set(g, open) {
		g.classList.toggle('open', open);
		var b = g.querySelector('.mtog');
		if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
	}
	groups.forEach(function (g) {
		var b = g.querySelector('.mtog');
		if (!b) return;
		b.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation();
			var open = !g.classList.contains('open');
			groups.forEach(function (o) { if (o !== g) set(o, false); });
			set(g, open);
		});
		if (g.classList.contains('on')) set(g, true);
	});
	nav.addEventListener('click', function (e) {
		var a = e.target.closest('.msub a');
		if (!a) return;
		try {
			var u = new URL(a.href);
			if (u.pathname.replace(/\/+$/, '') === location.pathname.replace(/\/+$/, '') && u.hash) {
				var x = nav.querySelector('.x');
				if (x) x.click();
			}
		} catch (err) {}
	});
})();


/* [mm-kb] Knowledge Base: instant search suggestions, TOC scroll-spy, mobile article nav. */
(function () {
	var main = document.querySelector('main.kb');
	if (!main) return;
	var data = [];
	try { data = JSON.parse((document.getElementById('kb-index') || {}).textContent || '[]'); } catch (e) {}
	var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
	[].slice.call(document.querySelectorAll('[data-kb-search]')).forEach(function (inp) {
		var box = inp.parentNode.querySelector('.kb-suggest'), sel = -1;
		function render() {
			var q = inp.value.trim().toLowerCase();
			sel = -1;
			if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
			var words = q.split(/\s+/);
			var hits = data.filter(function (d) { var t = (d.t + ' ' + d.c).toLowerCase(); return words.every(function (w) { return t.indexOf(w) > -1; }); }).slice(0, 8);
			var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&'); }).join('|') + ')', 'gi');
			box.innerHTML = hits.length
				? hits.map(function (d) { return '<a role="option" href="' + esc(d.u) + '">' + esc(d.t).replace(re, '<mark>$1</mark>') + '<small>' + esc(d.c) + '</small></a>'; }).join('')
				: '<p>No quick matches â€” press Enter to search all articles.</p>';
			box.hidden = false;
		}
		inp.addEventListener('input', render);
		inp.addEventListener('focus', render);
		inp.addEventListener('keydown', function (e) {
			var items = box.querySelectorAll('a');
			if (box.hidden || !items.length) return;
			if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
				e.preventDefault();
				sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
				[].forEach.call(items, function (a, i) { a.classList.toggle('on', i === sel); });
			} else if (e.key === 'Enter' && sel > -1) {
				e.preventDefault();
				location.href = items[sel].href;
			} else if (e.key === 'Escape') {
				box.hidden = true;
			}
		});
		document.addEventListener('click', function (e) { if (!inp.parentNode.contains(e.target)) box.hidden = true; });
	});
	var toc = [].slice.call(document.querySelectorAll('.kb-toc a'));
	if (toc.length && 'IntersectionObserver' in window) {
		var map = {};
		toc.forEach(function (a) { var el = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (el) map[el.id] = a; });
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (e.isIntersecting) { toc.forEach(function (a) { a.classList.remove('on'); }); if (map[e.target.id]) map[e.target.id].classList.add('on'); }
			});
		}, { rootMargin: '-110px 0px -70% 0px' });
		Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
	}
	if (window.matchMedia('(max-width: 900px)').matches) {
		var nav = document.querySelector('.kb-nav');
		if (nav) nav.open = false;
	}
})();


/* [mm-fix] Work load more: reveal the next batch of hidden project cards; hide the button when none are left. */
(function () {
	[].slice.call(document.querySelectorAll('[data-load-more]')).forEach(function (btn) {
		var sec = btn.closest('section') || document;
		var step = parseInt(btn.getAttribute('data-load-more'), 10) || 9;
		btn.addEventListener('click', function () {
			var next = [].slice.call(sec.querySelectorAll('.gcard.is-more[hidden]')).slice(0, step);
			next.forEach(function (c, i) {
				c.hidden = false;
				c.classList.remove('is-more');
				c.style.opacity = '0';
				c.style.transform = 'translateY(24px)';
				c.style.transition = 'opacity .6s ease ' + (i % 3) * 0.08 + 's, transform .6s ease ' + (i % 3) * 0.08 + 's';
				requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.opacity = '1'; c.style.transform = 'none'; }); });
			});
			if (!sec.querySelector('.gcard.is-more[hidden]')) {
				var wrap = btn.closest('.wmore') || btn;
				wrap.parentNode.removeChild(wrap);
			}
			if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 650);
			if (next[0]) { var f = next[0].querySelector('a,h3'); if (f && f.focus) { next[0].setAttribute('tabindex', '-1'); next[0].focus({ preventScroll: true }); } }
		});
	});
})();


/* [mm-pages] apply role: "Apply for this role" pre-selects the role and scrolls to the form. */
document.addEventListener('click', function (e) {
	var a = e.target.closest('[data-apply-role]');
	if (!a) return;
	var sel = document.querySelector('.apply-form select[name="role"]');
	if (sel) { var r = a.getAttribute('data-apply-role'); [].forEach.call(sel.options, function (o) { if (o.text === r) sel.value = o.value || o.text; }); }
	var name = document.querySelector('.apply-form input[name="name"]');
	if (name) setTimeout(function () { name.focus({ preventScroll: true }); }, 700);
});


/* [mm-funnel] Funnel landing page: reveal-on-scroll, hero video, founder video, header CTA opens the quote popup. */
(() => {
  if (!document.body.classList.contains('mm-funnel')) return;
  document.querySelectorAll('.hdr a.hdr-cta, .hdr .hdr-cta a').forEach(a => a.setAttribute('href', '#request-for-quotation'));
  const els = document.querySelectorAll('.fnl [data-fr]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  } else { els.forEach(el => el.classList.add('in')); }
  const hv = document.querySelector('.fnl-hero video[data-src]');
  if (hv && hv.dataset.src && !matchMedia('(prefers-reduced-motion: reduce)').matches) { hv.src = hv.dataset.src; const p = hv.play(); if (p && p.catch) p.catch(() => {}); }
  document.querySelectorAll('[data-fnl-video]').forEach(box => {
    const src = (box.dataset.src || '').trim();
    const btn = box.querySelector('.fplay');
    if (!btn) return;
    if (!src) { btn.hidden = true; return; }
    box.addEventListener('click', e => { if (!box.classList.contains('playing') && e.target !== btn && !btn.contains(e.target)) btn.click(); }); // [mm-funnel-fix6] whole thumbnail plays the video
    if (!/youtu|vimeo/.test(src)) { /* [mm-fnl-preload] warm the MP4 before the click */
      const slow = (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || '')));
      const warm = lvl => { if (!box._pre) { const pv = document.createElement('video'); pv.className = 'fpre'; pv.muted = true; pv.playsInline = true; pv.preload = lvl; pv.src = src; box.appendChild(pv); box._pre = pv; } else if (lvl === 'auto') box._pre.preload = 'auto'; };
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); warm(slow ? 'metadata' : 'auto'); } }, { rootMargin: '800px 0px' }); io.observe(box); } else warm('metadata');
      ['pointerenter', 'touchstart', 'focusin'].forEach(ev => box.addEventListener(ev, () => warm('auto'), { once: true, passive: true }));
    }
    btn.addEventListener('click', () => {
      let el;
      const yt = src.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
      const vm = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      if (yt || vm) {
        el = document.createElement('iframe');
        el.src = yt ? 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&rel=0' : 'https://player.vimeo.com/video/' + vm[1] + '?autoplay=1';
        el.allow = 'autoplay; fullscreen; picture-in-picture';
        el.setAttribute('allowfullscreen', '');
        el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
      } else {
        el = box._pre || document.createElement('video'); /* [mm-fnl-preload] */
        if (!box._pre) el.src = src; el.preload = 'auto'; el.classList.remove('fpre'); el.controls = false; el.classList.add('fcrop'); if (window.mmFnlCtl) window.mmFnlCtl(box, el); el.playsInline = true; el.autoplay = true;
        if (el.readyState < 3) { box.classList.add('loading'); const done = () => box.classList.remove('loading'); el.addEventListener('playing', done, { once: true }); el.addEventListener('error', done, { once: true }); }
      }
      box.appendChild(el);
      box.classList.add('playing');
      if (el.play) { const p = el.play(); if (p && p.catch) p.catch(() => {}); }
    });
  });
})();

/* [mm-fnl-ctl] custom controls for the cropped founder video (hides the AI watermark corner) */
window.mmFnlCtl = function (box, v) {
  if (box.querySelector('.fctl')) return;
  const I = { play: '<path d="M7 4.5v15l13-7.5z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', vol: '<path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9H4zm15.6 3 2.2-2.2-1.4-1.4-2.2 2.2-2.2-2.2-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4z"/>', fs: '<path d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/>' };
  const svg = p => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + p + '</svg>';
  const c = document.createElement('div');
  c.className = 'fctl';
  c.innerHTML = '<button type="button" class="fc-pp" aria-label="Pause">' + svg(I.pause) + '</button><div class="fc-bar" role="slider" aria-label="Seek" tabindex="0"><div class="fc-fill"></div></div><span class="fc-time">0:00 / 0:00</span><button type="button" class="fc-mute" aria-label="Mute">' + svg(I.vol) + '</button><button type="button" class="fc-fs" aria-label="Full screen">' + svg(I.fs) + '</button>';
  box.appendChild(c);
  const pp = c.querySelector('.fc-pp'), bar = c.querySelector('.fc-bar'), fill = c.querySelector('.fc-fill'), tm = c.querySelector('.fc-time'), mu = c.querySelector('.fc-mute'), fs = c.querySelector('.fc-fs');
  const f = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const sync = () => { const p = v.paused; box.classList.toggle('paused', p); pp.innerHTML = svg(p ? I.play : I.pause); pp.setAttribute('aria-label', p ? 'Play' : 'Pause'); };
  const tick = () => { const d = v.duration || 0; fill.style.width = (d ? v.currentTime / d * 100 : 0) + '%'; tm.textContent = f(v.currentTime) + ' / ' + f(d); };
  const tog = () => { if (v.paused) { const q = v.play(); if (q && q.catch) q.catch(() => {}); } else v.pause(); };
  pp.addEventListener('click', e => { e.stopPropagation(); tog(); });
  v.addEventListener('click', tog);
  ['play', 'pause', 'ended'].forEach(ev => v.addEventListener(ev, sync));
  ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(ev => v.addEventListener(ev, tick));
  const seek = e => { const r = bar.getBoundingClientRect(); const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (v.duration) v.currentTime = x * v.duration; tick(); };
  bar.addEventListener('pointerdown', e => { e.stopPropagation(); seek(e); try { bar.setPointerCapture(e.pointerId); } catch (_) {} const mv = ev => seek(ev); bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', mv), { once: true }); });
  bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') v.currentTime += 5; if (e.key === 'ArrowLeft') v.currentTime -= 5; });
  mu.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; mu.innerHTML = svg(v.muted ? I.mute : I.vol); mu.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute'); });
  fs.addEventListener('click', e => { e.stopPropagation(); if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen(); else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen(); });
  c.addEventListener('click', e => e.stopPropagation());
  sync(); tick();
};


/* Mobimint 3D hero animation - runs on /home-3d/ only */
if(document.body.classList.contains('home')){
(function(){
if(window.__mm3d)return;window.__mm3d=1;
var CSS=[
".mm-on{position:relative}",
".mm-on .badge{display:none!important}",
".mm-on .hero-in{position:relative;z-index:2;display:grid!important;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);align-items:center;gap:0;width:min(1560px,91vw)!important;max-width:none!important;margin-left:auto;margin-right:auto}",
".mm-on .hero-c{grid-column:1;grid-row:1;text-align:left!important;max-width:580px;margin:0!important;align-items:flex-start!important}",
".mm-on .hero-c .lead{margin-left:0!important;margin-right:0!important;max-width:520px!important}",
".mm-on .hero-c .btns{justify-content:flex-start!important}",
".mm-on .hero-c h1{text-align:left!important;font-size:clamp(34px,3.7vw,56px)!important;line-height:1.08!important;text-wrap:balance}",
".mm-on .hero-c h1 div{text-align:left!important}",
".mm-on{padding-top:128px!important;padding-bottom:36px!important;min-height:0!important}",
".mm-feats{list-style:none;margin:28px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px}",
".mm-feats li{display:inline-flex;align-items:center;gap:8px;font:700 13px \"Mona Sans\",Archivo,system-ui,sans-serif;color:#fff;padding:9px 14px;border-radius:99px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}",
".mm-feats svg{width:15px;height:15px}",
"#mm-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}",
".mm-on .mm-stage{grid-column:2;grid-row:1}",
".mm-stage{--cyan:#00cdfe;--blue:#0b5cff;--yellow:#ffc83d;--green:#5ee38b;--orange:#ff7a45;--navy:#0e1a31;--head:\"Mona Sans\",Archivo,system-ui,sans-serif;--body:\"Noto Sans\",Nokora,system-ui,sans-serif;",
"position:relative;height:clamp(540px,calc(100vh - 190px),720px);perspective:1700px;perspective-origin:50% 42%;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;color:#fff;font-family:var(--body);line-height:1.3;text-align:left}",
".mm-stage *,.mm-stage *:before,.mm-stage *:after{box-sizing:border-box}",
".mm-stage.mm-drag{cursor:grabbing}",
".mm-scene{position:absolute;left:50%;top:46%;width:300px;height:600px;margin:-300px 0 0 -150px;transform-style:preserve-3d;--x:1;--bx:0;--by:0;will-change:transform}",
".mm-fw{position:absolute;inset:0;perspective:1700px;perspective-origin:50% 42%;pointer-events:none}",
".mm-rc{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}",
".mm-halo{position:absolute;left:50%;top:46%;width:820px;height:820px;margin:-410px;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(0,170,255,.5),rgba(11,92,255,.2) 55%,transparent 100%);animation:mm-halo 5s ease-in-out infinite}",
"@keyframes mm-halo{50%{transform:scale(1.08);opacity:.8}}",
".mm-hint{position:absolute;left:0;top:6px;font:600 12px var(--head);color:rgba(255,255,255,.45);z-index:7}",
".mm-phone{position:absolute;inset:0;transform-style:preserve-3d}",
".mm-layer{position:absolute;inset:0;border-radius:50px;transform:translateZ(calc(var(--z)*1px + var(--x)*var(--ex)*1px))}",
".mm-body{background:linear-gradient(135deg,#2a3650,#121a2b 60%,#1b2640);border:2px solid rgba(160,180,215,.28)}",
".mm-body.mm-front{border:3px solid #9aa8c0;box-shadow:inset 0 0 0 2px #0a0f1b}",
".mm-bezel{inset:6px;border-radius:44px;background:#04060b}",
".mm-screen{inset:10px;border-radius:40px;background:#fff;overflow:hidden;color:#0e1a31;font-family:var(--body)}",
".mm-island{left:50%;width:88px;height:26px;inset:auto;top:19px;margin-left:-44px;border-radius:20px;background:#000;position:absolute}",
".mm-glass{inset:10px;border-radius:40px;pointer-events:none;background:linear-gradient(112deg,transparent 38%,rgba(255,255,255,.2) 50%,transparent 62%);background-size:300% 100%;background-position:var(--gp,50%) 0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}",
".mm-sb{position:absolute;left:0;right:0;top:0;height:46px;display:flex;justify-content:space-between;align-items:center;padding:6px 26px 0;font:700 13px var(--head);z-index:5;color:#0e1a31;transition:color .4s}",
".mm-sb i{display:inline-block;background:currentColor;border-radius:2px;margin-left:5px;vertical-align:middle}",
".mm-lock .mm-sb{color:#fff}",
".mm-scr{position:absolute;inset:0;padding:48px 16px 72px;opacity:0;transform:translateX(34px) scale(.96);filter:blur(6px);transition:opacity .6s,transform .7s cubic-bezier(.2,.9,.2,1),filter .6s;pointer-events:none}",
".mm-scr.mm-on2{opacity:1;transform:none;filter:none}",
".mm-scr.mm-out{transform:translateX(-34px) scale(.96)}",
".mm-hd{display:flex;justify-content:space-between;align-items:center;margin:2px 0 10px}",
".mm-hd .mm-h4{margin:0;font:800 18px var(--head);letter-spacing:-.02em;color:#0e1a31}",
".mm-ib{position:relative;width:34px;height:34px;border-radius:12px;background:#f1f4f9;display:grid;place-items:center;margin-left:6px}",
".mm-ib em{position:absolute;right:-4px;top:-4px;min-width:16px;height:16px;border-radius:8px;background:var(--orange);color:#fff;font:700 10px/16px var(--head);text-align:center;font-style:normal;transition:transform .4s cubic-bezier(.2,2,.3,1)}",
".mm-ib em.mm-pop{transform:scale(1.4)}",
".mm-hdr{display:flex}",
".mm-search{height:34px;border-radius:12px;background:#f1f4f9;color:#8592a8;font-size:12px;display:flex;align-items:center;gap:8px;padding:0 12px;margin-bottom:10px}",
".mm-pts{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:linear-gradient(120deg,#1a2c52,#0e1a31);color:#fff;margin-bottom:10px;position:relative;overflow:hidden}",
".mm-pts .mm-pst{width:30px;height:30px;border-radius:10px;background:linear-gradient(140deg,#ffc83d,#ff9d2e);display:grid;place-items:center;flex:none}",
".mm-pts b{display:block;font:800 13px var(--head)}.mm-pts small{font-size:9.5px;color:rgba(255,255,255,.65)}",
".mm-pts .bar{position:absolute;left:12px;right:12px;bottom:6px;height:3px;border-radius:2px;background:rgba(255,255,255,.15)}",
".mm-pts .bar i{display:block;height:100%;width:78%;border-radius:2px;background:linear-gradient(90deg,#ffc83d,#ff9d2e)}",
".mm-pts{padding-bottom:16px}",
".mm-promo{position:relative;height:92px;border-radius:20px;background:linear-gradient(130deg,#0b5cff,#00cdfe);color:#fff;padding:13px 14px;overflow:hidden;margin-bottom:10px}",
".mm-promo small{font:700 9px var(--head);letter-spacing:.16em;opacity:.85}",
".mm-promo .mm-h5{margin:4px 0 8px;font:800 19px/1.05 var(--head);letter-spacing:-.02em;color:#fff}",
".mm-promo .b{display:inline-block;background:#fff;color:#0b3aa8;font:700 10px var(--head);padding:6px 11px;border-radius:99px}",
".mm-promo:before,.mm-promo:after{content:\"\";position:absolute;border-radius:50%;background:rgba(255,255,255,.18)}",
".mm-promo:before{width:110px;height:110px;right:-26px;top:-34px}.mm-promo:after{width:60px;height:60px;right:44px;bottom:-30px}",
".mm-promo .sh{position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.35) 50%,transparent 65%);transform:translateX(-120%);animation:mm-shine 3.6s 1s infinite}",
"@keyframes mm-shine{60%,100%{transform:translateX(120%)}}",
".mm-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
".mm-tile{position:relative;border-radius:16px;background:#f6f8fb;padding:8px}",
".mm-tile .im{height:86px;border-radius:12px;display:grid;place-items:center}",
".mm-tile .im svg{height:70px}",
".mm-tile b{display:block;font:700 11px var(--head);margin:6px 0 1px;color:#0e1a31}",
".mm-tile s{font-size:10px;color:#7b889e;text-decoration:none}",
".mm-tile u{float:right;text-decoration:none;font:800 11px var(--head);color:#0b5cff;margin-top:-13px}",
".mm-hrt{position:absolute;right:14px;top:14px;width:26px;height:26px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 4px 10px rgba(14,26,49,.15)}",
".mm-hrt svg{width:14px;height:14px;fill:none;stroke:#0e1a31;stroke-width:2.4;transition:fill .3s,stroke .3s}",
".mm-hrt.mm-liked svg{fill:#ff4d6d;stroke:#ff4d6d;animation:mm-beat .5s}",
"@keyframes mm-beat{40%{transform:scale(1.6)}}",
".mm-tabs{position:absolute;left:12px;right:12px;bottom:12px;height:52px;border-radius:20px;background:#0e1a31;display:flex;justify-content:space-around;align-items:center;z-index:6;transition:opacity .4s,transform .4s}",
".mm-lock .mm-tabs{opacity:0;transform:translateY(30px)}",
".mm-tabs i{width:34px;height:34px;display:grid;place-items:center;border-radius:12px;opacity:.55;transition:background .3s,opacity .3s}",
".mm-tabs i svg{width:17px;height:17px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}",
".mm-tabs i.a{background:var(--cyan);opacity:1}.mm-tabs i.a svg{stroke:#06182c}",
".mm-wl{display:flex;gap:10px;align-items:center;padding:8px;border-radius:16px;background:#f6f8fb;margin-bottom:8px;opacity:0;transform:translateY(16px)}",
".mm-scr.mm-on2 .mm-wl{animation:mm-in .6s forwards}",
".mm-scr.mm-on2 .mm-wl:nth-child(2){animation-delay:.15s}.mm-scr.mm-on2 .mm-wl:nth-child(3){animation-delay:.3s}.mm-scr.mm-on2 .mm-wl:nth-child(4){animation-delay:.45s}",
"@keyframes mm-in{to{opacity:1;transform:none}}",
".mm-wl .th{width:54px;height:54px;border-radius:12px;display:grid;place-items:center;flex:none}.mm-wl .th svg{height:42px}",
".mm-wl .tx{flex:1;min-width:0}.mm-wl .tx b{display:block;font:700 12px var(--head);color:#0e1a31}",
".mm-wl .tx span{font:800 12px var(--head);color:#0b5cff}.mm-wl .tx s{font-size:10px;color:#9aa6ba;margin-left:4px}",
".mm-wl .dr{display:inline-block;margin-top:3px;font:700 9px var(--head);background:#dcf9e7;color:#0f9b52;padding:2px 7px;border-radius:99px}",
".mm-wl .go{width:32px;height:32px;border-radius:11px;background:#0e1a31;display:grid;place-items:center;flex:none;transition:background .3s,transform .2s}",
".mm-wl .go svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}",
".mm-wl .go .ok{display:none}",
".mm-press .mm-wl.m1 .go{background:#14a86a;transform:scale(.9)}.mm-press .mm-wl.m1 .go .ok{display:block}.mm-press .mm-wl.m1 .go .pl{display:none}",
".mm-sw{display:flex;align-items:center;justify-content:space-between;margin-top:4px;padding:10px 12px;border-radius:16px;background:#0e1a31;color:#fff;font:700 11px var(--head)}",
".mm-sw .k{width:36px;height:20px;border-radius:10px;background:rgba(255,255,255,.25);position:relative;transition:background .3s}",
".mm-sw .k:after{content:\"\";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .3s}",
".mm-alert .mm-sw .k{background:var(--green)}.mm-alert .mm-sw .k:after{transform:translateX(16px)}",
".mm-done{text-align:center;padding-top:10px;position:relative}",
".mm-ok{width:92px;height:92px;margin:4px auto 12px}",
".mm-ok svg{width:92px;height:92px;overflow:visible}",
".mm-ok circle{fill:none;stroke:#5ee38b;stroke-width:6;stroke-linecap:round;stroke-dasharray:264;stroke-dashoffset:264;transform:rotate(-90deg);transform-origin:50% 50%}",
".mm-ok path{fill:none;stroke:#5ee38b;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:60;stroke-dashoffset:60}",
".mm-scr.mm-on2 .mm-ok circle{animation:mm-draw .8s .25s cubic-bezier(.6,0,.2,1) forwards}",
".mm-scr.mm-on2 .mm-ok path{animation:mm-draw .5s .9s ease-out forwards}",
"@keyframes mm-draw{to{stroke-dashoffset:0}}",
".mm-done .mm-h5{margin:0 0 4px;font:800 19px var(--head);letter-spacing:-.02em;color:#0e1a31}",
".mm-done p{margin:0 0 12px;font-size:11px;color:#7b889e}",
".mm-rec{text-align:left;background:#f6f8fb;border-radius:18px;padding:11px 14px;margin-bottom:10px}",
".mm-rec div{display:flex;justify-content:space-between;font-size:11px;color:#4a566c;padding:3px 0}",
".mm-rec div.t{border-top:1px dashed #d4dbe7;margin-top:4px;padding-top:8px;font:800 13px var(--head);color:#0e1a31}",
".mm-earn{display:flex;align-items:center;gap:8px;justify-content:center;height:36px;border-radius:14px;background:linear-gradient(90deg,#fff3d2,#ffe3a8);color:#8a5a00;font:800 12px var(--head);margin-bottom:10px;opacity:0;transform:scale(.8)}",
".mm-scr.mm-on2 .mm-earn{animation:mm-pop .6s 1.6s cubic-bezier(.2,2,.3,1) forwards}",
"@keyframes mm-pop{to{opacity:1;transform:none}}",
".mm-trk{height:42px;border-radius:16px;background:var(--cyan);color:#06182c;font:800 13px var(--head);display:flex;align-items:center;justify-content:center}",
".mm-conf i{position:absolute;left:50%;top:60px;width:7px;height:7px;border-radius:2px;opacity:0}",
".mm-scr.mm-on2 .mm-conf i{animation:mm-conf 1.4s 1s ease-out forwards}",
"@keyframes mm-conf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--cx),var(--cy)) rotate(360deg)}}",
".mm-rw{text-align:center}",
".mm-ring{position:relative;width:132px;height:132px;margin:4px auto 10px}",
".mm-ring svg{width:132px;height:132px;transform:rotate(-90deg)}",
".mm-ring circle{fill:none;stroke-width:10;stroke-linecap:round}",
".mm-ring .bg{stroke:#eef1f6}",
".mm-ring .fg{stroke:url(#mm-gg);stroke-dasharray:339;stroke-dashoffset:339;transition:stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1)}",
".mm-scr.mm-on2 .mm-ring .fg{stroke-dashoffset:75}",
".mm-ring .c{position:absolute;inset:0;display:grid;place-content:center;text-align:center}",
".mm-ring .c b{font:800 28px var(--head);letter-spacing:-.03em;color:#0e1a31}.mm-ring .c small{font-size:10px;color:#7b889e;margin-top:-2px}",
".mm-tier{display:flex;justify-content:space-between;font:700 10px var(--head);color:#4a566c;margin-bottom:5px}",
".mm-tb{height:6px;border-radius:3px;background:#eef1f6;margin-bottom:12px;overflow:hidden}.mm-tb i{display:block;height:100%;width:0;border-radius:3px;background:linear-gradient(90deg,#ffc83d,#ff9d2e);transition:width 1.6s cubic-bezier(.2,.8,.2,1)}",
".mm-scr.mm-on2 .mm-tb i{width:78%}",
".mm-rwd{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 10px;border-radius:15px;background:#f6f8fb;margin-bottom:7px}",
".mm-rwd .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;flex:none}",
".mm-rwd b{display:block;font:700 11.5px var(--head);color:#0e1a31}.mm-rwd small{font-size:10px;color:#7b889e}",
".mm-rwd .rd{margin-left:auto;font:800 10px var(--head);padding:7px 11px;border-radius:99px;background:#0e1a31;color:#fff;transition:background .3s,color .3s;white-space:nowrap}",
".mm-redeemed .mm-rwd.m1 .rd{background:#14a86a}",
".mm-rwd .rd .y{display:none}.mm-redeemed .mm-rwd.m1 .rd .y{display:inline}.mm-redeemed .mm-rwd.m1 .rd .n{display:none}",
".mm-lk{background:linear-gradient(170deg,#1a1f4a,#0b1230 55%,#06142e);color:#fff;padding:0}",
".mm-lk:before{content:\"\";position:absolute;inset:0;background:radial-gradient(circle at 80% 10%,rgba(0,205,254,.35),transparent 50%),radial-gradient(circle at 10% 70%,rgba(122,60,255,.35),transparent 50%)}",
".mm-lk .tm{position:relative;text-align:center;padding-top:64px}",
".mm-lk .tm small{font:600 12px var(--head);opacity:.8}",
".mm-lk .tm b{display:block;font:700 62px/1 var(--head);letter-spacing:-.03em;margin-top:2px}",
".mm-nt{position:relative;display:flex;gap:9px;margin:0 12px 8px;padding:10px 11px;border-radius:18px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.2);opacity:0;transform:translateY(-40px) scale(.9)}",
".mm-scr.mm-on2 .mm-nt{animation:mm-ntin .7s cubic-bezier(.2,1.4,.3,1) forwards}",
".mm-scr.mm-on2 .mm-nt:nth-of-type(1){animation-delay:.4s}.mm-scr.mm-on2 .mm-nt:nth-of-type(2){animation-delay:1.5s}.mm-scr.mm-on2 .mm-nt:nth-of-type(3){animation-delay:2.6s}",
"@keyframes mm-ntin{to{opacity:1;transform:none}}",
".mm-nt .ai{width:30px;height:30px;border-radius:9px;background:linear-gradient(150deg,#1d3a78,#0b1630);display:grid;place-items:center;flex:none}.mm-nt .ai svg{width:20px;height:20px}",
".mm-nt b{display:flex;justify-content:space-between;font:700 11px var(--head)}.mm-nt b em{font-style:normal;font-weight:600;opacity:.65;font-size:9.5px}",
".mm-nt span{font-size:10.5px;line-height:1.35;opacity:.92;display:block;margin-top:1px}",
".mm-nts{position:absolute;left:0;right:0;top:170px}",
".mm-lk .bt{position:absolute;bottom:26px;left:0;right:0;display:flex;justify-content:space-between;padding:0 30px}",
".mm-lk .bt i{width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.18);display:block}",
".mm-floor{position:absolute;left:50%;top:calc(100% + 14px);width:1100px;height:1100px;margin:-550px 0 0 -550px;transform:rotateX(90deg);opacity:calc(1 - var(--x)*1.4)}",
".mm-floor .g2{position:absolute;inset:0;background-image:linear-gradient(rgba(0,205,254,.26) 1px,transparent 1px),linear-gradient(90deg,rgba(0,205,254,.26) 1px,transparent 1px);background-size:55px 55px;-webkit-mask-image:radial-gradient(circle,#000 0,transparent 60%);mask-image:radial-gradient(circle,#000 0,transparent 60%)}",
".mm-floor .gl{position:absolute;left:50%;top:50%;width:520px;height:520px;margin:-260px;border-radius:50%;background:radial-gradient(circle,rgba(0,205,254,.6),rgba(11,92,255,.18) 45%,transparent 68%)}",
".mm-floor svg{position:absolute;left:50%;top:50%;width:700px;height:700px;margin:-350px;animation:mm-spin 46s linear infinite}",
".mm-floor svg text{font:800 24px var(--head);letter-spacing:.3em;fill:rgba(255,255,255,.55)}",
"@keyframes mm-spin{to{transform:rotate(360deg)}}",
".mm-shock{position:absolute;left:50%;top:50%;width:200px;height:200px;margin:-100px;border-radius:50%;border:3px solid var(--cyan);opacity:0}",
".mm-play .mm-shock{animation:mm-shock 1.5s 2.3s ease-out forwards}",
"@keyframes mm-shock{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(6.5)}}",
".mm-fc{--c:0;position:absolute;left:50%;top:50%;width:var(--w,220px);",
"transform:translate3d(calc(var(--tx)*var(--c)*1px - 50%),calc(var(--ty)*var(--c)*1px - 50%),calc(var(--z)*var(--c)*1px)) rotateY(calc(var(--by)*-.7deg)) rotateX(calc(var(--bx)*.7deg)) scale(calc(.35 + .65*var(--c)));",
"opacity:min(1,calc(var(--c)*1.8))}",
".mm-bob{animation:mm-bob 6.5s ease-in-out infinite;animation-delay:var(--d,0s)}",
"@keyframes mm-bob{50%{transform:translateY(-12px) rotate(.6deg)}}",
".mm-in{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:20px;background:linear-gradient(145deg,rgba(40,62,108,.92),rgba(18,32,62,.92));border:1px solid rgba(255,255,255,.22);box-shadow:0 26px 60px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.25);transition:opacity .5s,transform .7s cubic-bezier(.2,1.6,.3,1)}",
".mm-fc.mm-st:not(.mm-show) .mm-in{opacity:0;transform:scale(.6) translateY(24px)}",
".mm-ti{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center}",
".mm-ti svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}",
".mm-in small{display:block;font:600 10px var(--head);letter-spacing:.04em;color:rgba(255,255,255,.6);text-transform:uppercase}",
".mm-in b{display:block;font:700 13px/1.25 var(--head);color:#fff}",
".mm-in .m{font-size:11px;color:rgba(255,255,255,.72)}",
".mm-stat{display:block}",
".mm-stat .big{font:800 34px var(--head);letter-spacing:-.03em;display:flex;align-items:baseline;gap:8px;color:#fff}",
".mm-stat .big em{font:700 11px var(--head);color:var(--green);font-style:normal}",
".mm-stat svg{display:block;margin-top:6px}",
".mm-stat polyline{stroke-dasharray:240;stroke-dashoffset:240;animation:mm-draw 2.2s 2.6s ease-out forwards}",
".mm-row{display:flex;gap:8px}",
".mm-row .mm-in{padding:9px 14px;border-radius:99px;font:700 12px var(--head);gap:8px;color:#fff;white-space:nowrap}",
".mm-row .mm-in svg{width:14px;height:14px}",
".mm-row .dt{width:8px;height:8px;border-radius:50%;background:var(--green);box-shadow:0 0 10px var(--green)}",
".mm-sync{animation:mm-spin 2.2s linear infinite}",
".mm-num{display:inline-block;min-width:1.6em}",
".mm-ptx{transition:opacity .35s}",
".mm-ptx.mm-f{opacity:0}",
".mm-icon{--c:0;position:absolute;left:50%;top:50%;width:112px;height:112px;transform-style:preserve-3d;",
"transform:translate3d(calc(var(--tx)*var(--c)*1px - 56px),calc(var(--ty)*var(--c)*1px - 56px),calc(var(--z)*var(--c)*1px)) scale(calc(.35 + .65*var(--c)));opacity:min(1,calc(var(--c)*1.8))}",
".mm-isp{position:absolute;inset:0;transform-style:preserve-3d;animation:mm-iy 9s ease-in-out infinite}",
"@keyframes mm-iy{0%,100%{transform:rotateY(-32deg) rotateX(10deg) translateY(0)}50%{transform:rotateY(32deg) rotateX(-6deg) translateY(-14px)}}",
".mm-il{position:absolute;inset:0;border-radius:30px;background:#16264a;border:1px solid rgba(255,255,255,.12)}",
".mm-il.f{transform:translateZ(3px);background:linear-gradient(150deg,#1d3a78,#0b1630);border:1px solid rgba(255,255,255,.3);display:grid;place-items:center;box-shadow:0 0 50px rgba(0,205,254,.45)}",
".mm-il.f svg{width:70px;height:70px}",
".mm-rail{position:absolute;left:36%;bottom:10px;transform:translateX(-50%);display:flex;gap:10px;z-index:6;width:min(440px,66%)}",
".mm-rail div{flex:1;font:700 10.5px var(--head);letter-spacing:.07em;text-transform:uppercase;color:rgba(255,255,255,.4);transition:color .4s;white-space:nowrap}",
".mm-rail div i{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.14);margin-bottom:8px;overflow:hidden}",
".mm-rail div i:after{content:\"\";display:block;height:100%;background:var(--cyan);width:calc(var(--sp,0)*100%)}",
".mm-rail div.a{color:#fff}.mm-rail div b{color:var(--cyan);margin-right:5px}",
"@media (max-width:980px){",
".mm-on .hero-in{grid-template-columns:1fr!important}",
".mm-on .hero-c{grid-row:1}.mm-on .mm-stage{grid-column:1;grid-row:2}",
".mm-on .hero-c{margin:0 auto!important;text-align:center!important}",
".mm-on .hero-c .btns{justify-content:center!important}.mm-feats{justify-content:center}",
".mm-stage{height:560px}.mm-hint{display:none}",
"}",
"@media (prefers-reduced-motion:reduce){.mm-bob,.mm-isp,.mm-sync,.mm-floor svg,.mm-promo .sh,.mm-halo{animation:none!important}}"
].join("\n");
var HEART='<svg viewBox="0 0 24 24"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg>';
var STAR='<svg viewBox="0 0 24 24" fill="#fff" stroke="none"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg>';
var BELL='<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg>';
var BAG='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0e1a31" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/></svg>';
var BOTTLE='<svg viewBox="0 0 120 160"><rect x="46" y="8" width="28" height="22" rx="6" fill="#1b2a4a"/><rect x="28" y="38" width="64" height="112" rx="20" fill="url(#mm-gb)"/><rect x="38" y="52" width="9" height="84" rx="4.5" fill="#fff" opacity=".35"/><rect x="52" y="86" width="30" height="28" rx="4" fill="#fff" opacity=".9"/></svg>';
var TOTE='<svg viewBox="0 0 120 160"><path d="M24 56h72l8 92H16z" fill="url(#mm-gt)"/><path d="M42 58c0-34 36-34 36 0" stroke="#1b2a4a" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="40" y="92" width="40" height="8" rx="4" fill="#fff" opacity=".7"/></svg>';
var HOOD='<svg viewBox="0 0 120 160"><path d="M30 40l30-12 30 12 18 30-16 10-8-12v70H36V68l-8 12-16-10z" fill="url(#mm-gh)"/><path d="M48 34c4 14 20 14 24 0" stroke="#fff" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/></svg>';
var MARK='<svg><use href="#mm-mark"/></svg>';
var CHK='<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7"/></svg>';
var PLUS='<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
var HTML = ''
+'<svg width="0" height="0" style="position:absolute"><defs>'
+'<linearGradient id="mm-gb" x1="0" x2="1"><stop offset="0" stop-color="#00cdfe"/><stop offset="1" stop-color="#0b5cff"/></linearGradient>'
+'<linearGradient id="mm-gt" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff7a45"/></linearGradient>'
+'<linearGradient id="mm-gh" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7a3cff"/><stop offset="1" stop-color="#00cdfe"/></linearGradient>'
+'<linearGradient id="mm-gg" x1="0" x2="1"><stop offset="0" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff7a45"/></linearGradient>'
+'<symbol id="mm-mark" viewBox="0 0 64 64"><g transform="translate(6 0) skewX(-18)"><rect x="14" y="20" width="11" height="34" rx="5.5" fill="#ffc83d"/><rect x="29" y="10" width="11" height="44" rx="5.5" fill="#5ee38b"/><rect x="44" y="4" width="11" height="50" rx="5.5" fill="#1fb6ff"/></g></symbol>'
+'</defs></svg>'
+'<div class="mm-hint">Move your mouse or drag to rotate</div>'
+'<div class="mm-fw"><div class="mm-scene" id="mm-scene2"><div class="mm-floor"><div class="g2"></div><div class="gl"></div>'
+'<svg viewBox="0 0 700 700"><defs><path id="mm-cp" d="M350,350 m-300,0 a300,300 0 1,1 600,0 a300,300 0 1,1 -600,0"/></defs><text><textPath href="#mm-cp">WISHLIST â€¢ PUSH NOTIFICATIONS â€¢ REWARD POINTS â€¢ NATIVE iOS &amp; ANDROID â€¢</textPath></text></svg>'
+'<div class="mm-shock"></div></div></div></div>'
+'<div class="mm-halo"></div>'
+'<canvas class="mm-rc" id="mm-cb"></canvas>'
+'<div class="mm-scene" id="mm-scene">'
+ '<div class="mm-phone" id="mm-phone">'
+  '<div class="mm-layer mm-bezel" style="--z:1;--ex:40"></div>'
+  '<div class="mm-layer mm-screen" style="--z:2;--ex:110" id="mm-screenL">'
+   '<div class="mm-sb"><span>9:41</span><span><i style="width:14px;height:8px"></i><i style="width:11px;height:11px;border-radius:50%"></i><i style="width:22px;height:11px;border-radius:3px"></i></span></div>'
+   '<div class="mm-scr s0 mm-on2">'
+    '<div class="mm-hd"><div class="mm-h4">Lumen &amp; Co.</div><div class="mm-hdr"><div class="mm-ib"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0e1a31" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg></div><div class="mm-ib">'+BAG+'<em class="mm-cartn">0</em></div></div></div>'
+    '<div class="mm-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8592a8" stroke-width="3" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Search products</div>'
+    '<div class="mm-pts"><div class="mm-pst">'+STAR+'</div><div><b>1,240 points</b><small>Gold member Â· 212 to Platinum</small></div><div class="bar"><i></i></div></div>'
+    '<div class="mm-promo"><div class="sh"></div><small>SUMMER DROP</small><div class="mm-h5">Up to 30% off</div><span class="b">Shop now â†’</span></div>'
+    '<div class="mm-grid"><div class="mm-tile"><div class="im" style="background:#dff3ff">'+BOTTLE+'</div><span class="mm-hrt" id="mm-h1">'+HEART+'</span><b>Glow Serum</b><s>30 ml</s><u>$48</u></div>'
+    '<div class="mm-tile"><div class="im" style="background:#fff1de">'+TOTE+'</div><span class="mm-hrt">'+HEART+'</span><b>Daily Tote</b><s>Canvas</s><u>$36</u></div></div>'
+   '</div>'
+   '<div class="mm-scr s1">'
+    '<div class="mm-hd"><div class="mm-h4">Wishlist <span style="color:#8592a8;font-weight:700">3</span></div><div class="mm-ib">'+BAG+'<em class="mm-cartn">0</em></div></div>'
+    '<div class="mm-wl m1"><div class="th" style="background:#dff3ff">'+BOTTLE+'</div><div class="tx"><b>Glow Serum 30 ml</b><span>$48.00</span><s>$56.00</s><br><i class="dr">PRICE DROP âˆ’15%</i></div><div class="go"><svg class="pl" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><svg class="ok" viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7"/></svg></div></div>'
+    '<div class="mm-wl"><div class="th" style="background:#fff1de">'+TOTE+'</div><div class="tx"><b>Daily Tote</b><span>$36.00</span><br><i class="dr" style="background:#eef1f6;color:#7b889e">IN STOCK</i></div><div class="go"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div></div>'
+    '<div class="mm-wl"><div class="th" style="background:#efe6ff">'+HOOD+'</div><div class="tx"><b>Cloud Hoodie</b><span>$72.00</span><br><i class="dr" style="background:#fff1de;color:#c46a00">LOW STOCK</i></div><div class="go"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div></div>'
+    '<div class="mm-sw"><span>Notify me on price drops</span><span class="k"></span></div>'
+   '</div>'
+   '<div class="mm-scr s2"><div class="mm-done mm-conf">'
+    '<div class="mm-ok"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="42"/><path d="M30 49l13 13 24-27"/></svg></div>'
+    '<div class="mm-h5">Payment successful</div><p>Order #1042 Â· arrives Friday</p>'
+    '<div class="mm-rec"><div><span>Glow Serum 30 ml</span><span>$48.00</span></div><div><span>Shipping</span><span>Free</span></div><div class="t"><span>Total</span><span>$48.00</span></div></div>'
+    '<div class="mm-earn">'+STAR.replace('fill="#fff"','fill="#e8a400"').replace('<svg','<svg width="14" height="14"')+' +48 reward points earned</div>'
+    '<div class="mm-trk">Track order</div>'
+    '<i style="background:#ffc83d;--cx:-90px;--cy:-40px"></i><i style="background:#00cdfe;--cx:90px;--cy:-50px"></i><i style="background:#5ee38b;--cx:-60px;--cy:-80px"></i><i style="background:#ff7a45;--cx:70px;--cy:-10px"></i><i style="background:#7a3cff;--cx:-110px;--cy:20px"></i><i style="background:#ffc83d;--cx:110px;--cy:10px"></i><i style="background:#00cdfe;--cx:20px;--cy:-90px"></i><i style="background:#5ee38b;--cx:-30px;--cy:-60px"></i>'
+   '</div></div>'
+   '<div class="mm-scr s3"><div class="mm-rw">'
+    '<div class="mm-hd"><div class="mm-h4">Rewards</div><div class="mm-ib"><svg width="16" height="16" viewBox="0 0 24 24" fill="#ffb020" stroke="none"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg></div></div>'
+    '<div class="mm-ring"><svg viewBox="0 0 132 132"><circle class="bg" cx="66" cy="66" r="54"/><circle class="fg" cx="66" cy="66" r="54"/></svg><div class="c"><b id="mm-pts">1,240</b><small>points</small></div></div>'
+    '<div class="mm-tier"><span>â˜… Gold</span><span>212 pts to Platinum</span></div><div class="mm-tb"><i></i></div>'
+    '<div class="mm-rwd m1"><div class="ic" style="background:#dcf9e7"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f9b52" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16v4H4zM6 12v8h12v-8M12 8v12M12 8c-3 0-4-4-1-4 2 0 1 4 1 4zm0 0c3 0 4-4 1-4-2 0-1 4-1 4z"/></svg></div><div><b>$10 off coupon</b><small>500 pts</small></div><span class="rd"><span class="n">Redeem</span><span class="y">âœ“ Redeemed</span></span></div>'
+    '<div class="mm-rwd"><div class="ic" style="background:#dff3ff"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0b5cff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/></svg></div><div><b>Free shipping</b><small>300 pts</small></div><span class="rd">Redeem</span></div>'
+   '</div></div>'
+   '<div class="mm-scr s4 mm-lk">'
+    '<div class="tm"><small>Thursday, 3 December</small><b>9:41</b></div>'
+    '<div class="mm-nts">'
+     '<div class="mm-nt"><div class="ai">'+MARK+'</div><div style="flex:1"><b>Lumen &amp; Co. <em>now</em></b><span>Price drop! Glow Serum on your wishlist is now 15% off.</span></div></div>'
+     '<div class="mm-nt"><div class="ai">'+MARK+'</div><div style="flex:1"><b>Lumen &amp; Co. <em>2m ago</em></b><span>You earned 48 points. Redeem a $10 reward today.</span></div></div>'
+     '<div class="mm-nt"><div class="ai">'+MARK+'</div><div style="flex:1"><b>Lumen &amp; Co. <em>1h ago</em></b><span>Order #1042 has shipped â€” track it live.</span></div></div>'
+    '</div><div class="bt"><i></i><i></i></div>'
+   '</div>'
+   '<div class="mm-tabs"><i class="a"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg></i><i><svg viewBox="0 0 24 24"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg></i><i><svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg></i><i><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/></svg></i></div>'
+  '</div>'
+  '<div class="mm-layer mm-island" style="--z:4;--ex:150"></div>'
+  '<div class="mm-layer mm-glass" style="--z:5;--ex:215" id="mm-glass"></div>'
+ '</div>'
+ '<div class="mm-fc" data-i="0" style="--tx:-305;--ty:-215;--z:120;--w:244px"><div class="mm-bob" style="--d:-1s"><div class="mm-in"><div class="mm-ti" style="background:linear-gradient(140deg,#00cdfe,#0b5cff)">'+BELL+'</div><div><small>Lumen &amp; Co. Â· push Â· now</small><b class="mm-ptx" id="mm-ptx">New: Summer drop is live â€” up to 30% off</b></div></div></div></div>'
+ '<div class="mm-fc" data-i="1" style="--tx:318;--ty:-175;--z:175;--w:196px"><div class="mm-bob" style="--d:-3s"><div class="mm-in mm-stat"><small>Conversion rate</small><div class="big">+38%<em>â–² vs. mobile web</em></div><svg width="168" height="40" viewBox="0 0 168 40" fill="none"><polyline points="2,34 26,30 48,32 70,20 94,24 118,12 142,15 166,3" stroke="#5ee38b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div></div>'
+ '<div class="mm-fc mm-st s0 mm-show" data-i="2" style="--tx:322;--ty:40;--z:135;--w:240px"><div class="mm-bob" style="--d:-2s"><div class="mm-in"><div class="mm-ti" style="background:rgba(0,205,254,.2)"><svg class="mm-sync" viewBox="0 0 24 24" style="stroke:#00cdfe"><path d="M20 12a8 8 0 01-14 5M4 12a8 8 0 0114-5M18 3v4h-4M6 21v-4h4"/></svg></div><div><small>Shopify sync</small><b>1,248 products live</b><span class="m">Inventory &amp; prices in real time</span></div></div></div></div>'
+ '<div class="mm-fc mm-st s1" data-i="2" style="--tx:322;--ty:40;--z:135;--w:240px"><div class="mm-bob" style="--d:-2s"><div class="mm-in"><div class="mm-ti" style="background:linear-gradient(140deg,#ff4d6d,#ff7a45)"><svg viewBox="0 0 24 24" style="fill:#fff"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg></div><div><small>Wishlist</small><b>3 saved Â· alerts on</b><span class="m">Price-drop &amp; back-in-stock pings</span></div></div></div></div>'
+ '<div class="mm-fc mm-st s2" data-i="2" style="--tx:322;--ty:40;--z:135;--w:240px"><div class="mm-bob" style="--d:-2s"><div class="mm-in"><div class="mm-ti" style="background:linear-gradient(140deg,#5ee38b,#14a86a)">'+CHK+'</div><div><small>Order #1042 paid</small><b>$48.00 Â· one tap</b><span class="m">Apple Pay Â· Google Pay</span></div></div></div></div>'
+ '<div class="mm-fc mm-st s3" data-i="2" style="--tx:322;--ty:40;--z:135;--w:240px"><div class="mm-bob" style="--d:-2s"><div class="mm-in"><div class="mm-ti" style="background:linear-gradient(140deg,#ffc83d,#ff9d2e)">'+STAR+'</div><div><small>Reward points</small><b>+48 pts Â· Gold member</b><span class="m">212 pts to Platinum</span></div></div></div></div>'
+ '<div class="mm-fc mm-st s4" data-i="2" style="--tx:322;--ty:40;--z:135;--w:240px"><div class="mm-bob" style="--d:-2s"><div class="mm-in"><div class="mm-ti" style="background:linear-gradient(140deg,#7a3cff,#0b5cff)">'+BELL+'</div><div><small>Push notifications</small><b>62% open rate</b><span class="m">Segmented &amp; personalised</span></div></div></div></div>'
+ '<div class="mm-fc" data-i="3" style="--tx:296;--ty:236;--z:80;--w:250px"><div class="mm-bob" style="--d:-4s"><div class="mm-row"><div class="mm-in"><svg viewBox="0 0 24 24" fill="#ff4d6d" stroke="none"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg><span><span class="mm-num" id="mm-wn">2</span> saved</span></div><div class="mm-in"><svg viewBox="0 0 24 24" fill="#ffc83d" stroke="none"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg><span><span class="mm-num" id="mm-pn" style="min-width:3em">1,240</span> pts</span></div></div></div></div>'
+ '<div class="mm-fc" data-i="4" style="--tx:-262;--ty:248;--z:60;--w:190px"><div class="mm-bob" style="--d:-5s"><div class="mm-row"><div class="mm-in"><i class="dt"></i>iOS</div><div class="mm-in"><i class="dt"></i>Android</div></div></div></div>'
+ '<div class="mm-icon" id="mm-icon" data-i="5" style="--tx:-310;--ty:30;--z:230"><div class="mm-isp" id="mm-isp"><div class="mm-il f">'+MARK+'</div></div></div>'
+'</div>'
+'<canvas class="mm-rc" id="mm-cf"></canvas>'
+'<div class="mm-rail" id="mm-rail"><div class="a"><i></i><b>01</b>Browse</div><div><i></i><b>02</b>Wishlist</div><div><i></i><b>03</b>Checkout</div><div><i></i><b>04</b>Rewards</div><div><i></i><b>05</b>Push</div></div>';
function boot(){
var hero=document.querySelector('section.hero'); var inner=hero&&hero.querySelector('.hero-in');
if(!hero||!inner||hero.classList.contains('mm-on'))return;
var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
hero.classList.add('mm-on');
var stage=document.createElement('div');stage.className='mm-stage mm-play';stage.innerHTML=HTML;
var hc0=inner.querySelector('.hero-c');
if(hc0&&hc0.nextSibling)inner.insertBefore(stage,hc0.nextSibling);else inner.appendChild(stage);
var hc=inner.querySelector('.hero-c');
if(hc){var ul=document.createElement('ul');ul.className='mm-feats';
ul.innerHTML='<li><svg viewBox="0 0 24 24" fill="#ff4d6d"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg>Wishlist</li><li><svg viewBox="0 0 24 24" fill="none" stroke="#00cdfe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg>Push notifications</li><li><svg viewBox="0 0 24 24" fill="#ffc83d"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg>Reward points</li>';
hc.appendChild(ul);}
var fx=document.createElement('canvas');fx.id='mm-fx';hero.insertBefore(fx,hero.firstChild);
engine(hero,stage,fx);
}
function engine(hero,stage,fx){
var $=function(s){return stage.querySelector(s)}, $$=function(s){return [].slice.call(stage.querySelectorAll(s))};
var scene=$('#mm-scene'),scene2=$('#mm-scene2'),phone=$('#mm-phone'),glass=$('#mm-glass'),screenL=$('#mm-screenL');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var MM_LOW=!!(window.matchMedia&&matchMedia("(max-width: 900px), (pointer: coarse)").matches);var N=MM_LOW?6:14,frag=document.createDocumentFragment();
for(var i=N-1;i>=0;i--){var d=document.createElement('div');d.className='mm-layer mm-body'+(i===0?' mm-front':'');d.style.cssText='--z:'+(-i*1.15*14/N)+';--ex:'+(-i*16*14/N);frag.appendChild(d)}
phone.insertBefore(frag,phone.firstChild);
var isp=$('#mm-isp');for(var k=1;k<=7;k++){var l=document.createElement('div');l.className='mm-il';l.style.transform='translateZ('+(-k*2.5-1)+'px)';isp.insertBefore(l,isp.firstChild)}
var cards=$$('.mm-fc'),icon=$('#mm-icon'),railItems=$$('#mm-rail div');
var screens=[$('.s0'),$('.s1'),$('.s2'),$('.s3'),$('.s4')], stepCards=$$('.mm-fc.mm-st');
var tabs=$$('.mm-tabs i'), tabMap=[0,1,0,2,0];
var carts=$$('.mm-cartn'), h1=$('#mm-h1'), ptx=$('#mm-ptx'), wn=$('#mm-wn'), pn=$('#mm-pn'), ptsBig=$('#mm-pts');
var MSG=['New: Summer drop is live â€” up to 30% off','Price drop! Your wishlisted Glow Serum is 15% off','Your order #1042 is confirmed and on its way','You earned 48 points â€” redeem a $10 reward','Flash sale ends tonight â€” do not miss it'];
var NS=5,INTRO=3.7,STEP=4.4,S=1,SW=0,SH=0,D=1700;
var t0=performance.now(),cur=-1,flags={};
var tgt={x:0,y:0},tilt={x:0,y:0},drag={on:false,yaw:0,px:0};
var clamp=function(v,a,b){return Math.max(a==null?0:a,Math.min(b==null?1:b,v))};
var easeOut=function(p){return 1-Math.pow(1-p,4)};
var back=function(p){var c1=1.5,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)};
var fmt=function(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')};
var cB=$('#mm-cb'),cF=$('#mm-cf'),xB=cB.getContext('2d'),xF=cF.getContext('2d'),cx=fx.getContext('2d');
function resize(){
var r=stage.getBoundingClientRect();SW=r.width;SH=r.height;
S=Math.min(r.width/900,r.height/790,1.12);
var dpr=Math.min(window.devicePixelRatio||1,MM_LOW?1:1.5);
var hw=hero.clientWidth,hh=hero.clientHeight;
[cB,cF].forEach(function(c){c.width=r.width*dpr;c.height=r.height*dpr});
fx.width=hw*dpr;fx.height=hh*dpr;
}
window.addEventListener('resize',resize);resize();
setTimeout(resize,600);
hero.addEventListener('pointermove',function(e){
tgt.y=(e.clientX/innerWidth-.5)*2;tgt.x=(e.clientY/innerHeight-.5)*2;
if(drag.on){drag.yaw+=(e.clientX-drag.px)*.45;drag.px=e.clientX}
});
stage.addEventListener('pointerdown',function(e){drag.on=true;drag.px=e.clientX;stage.classList.add('mm-drag')});
window.addEventListener('pointerup',function(){drag.on=false;stage.classList.remove('mm-drag')});
hero.addEventListener('pointerleave',function(){tgt.x=0;tgt.y=0});
function setText(el,txt){el.classList.add('mm-f');setTimeout(function(){el.textContent=txt;el.classList.remove('mm-f')},300)}
function setStep(s){
cur=s;
screens.forEach(function(el,i){el.classList.toggle('mm-on2',i===s);el.classList.toggle('mm-out',i<s)});
stepCards.forEach(function(el,i){el.classList.toggle('mm-show',i===s)});
railItems.forEach(function(el,i){el.classList.toggle('a',i===s)});
screenL.classList.toggle('mm-lock',s===4);
tabs.forEach(function(el,i){el.classList.toggle('a',i===tabMap[s])});
setText(ptx,MSG[s]);
if(s===0){flags={};screens[1].classList.remove('mm-press','mm-alert');screens[3].classList.remove('mm-redeemed');h1.classList.remove('mm-liked');carts.forEach(function(c){c.textContent='0'});wn.textContent='2';pn.textContent='1,240';ptsBig.textContent='1,240'}
}
function flag(name,on,fn){if(on&&!flags[name]){flags[name]=1;fn()}}
var P=[],cols=['0,205,254','255,200,61','94,227,139','255,255,255'];
for(var p=0;p<80;p++)P.push({x:Math.random(),y:Math.random(),z:Math.random()*.9+.1,v:Math.random()*.00006+.00002,c:cols[p%4===3?3:(Math.random()*3|0)],ph:Math.random()*6});
function drawFx(t){
var w=fx.width,h=fx.height,dpr=window.devicePixelRatio||1;cx.clearRect(0,0,w,h);
for(var i=0;i<P.length;i++){var q=P[i];q.y-=q.v*q.z*16;if(q.y<-.05){q.y=1.05;q.x=Math.random()}
var x=(q.x+tilt.y*.012*q.z)*w+Math.sin(t*.6+q.ph)*8*q.z,y=q.y*h+tilt.x*10*q.z;
var r=(1+q.z*2.6)*dpr,a=(.15+q.z*.5)*(.6+.4*Math.sin(t*1.5+q.ph));
var g=cx.createRadialGradient(x,y,0,x,y,r*3);g.addColorStop(0,'rgba('+q.c+','+a+')');g.addColorStop(1,'rgba('+q.c+',0)');
cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r*3,0,6.283);cx.fill()}
}
var RINGS=[{R:320,a:74,b:-14,v:.63,c:'0,205,254'},{R:250,a:62,b:34,v:-.45,c:'255,200,61'},{R:392,a:80,b:8,v:.29,c:'94,227,139'}];
var rad=Math.PI/180;
function drawRings(t,e,rx,ry,bob){
var dpr=Math.min(window.devicePixelRatio||1,MM_LOW?1:1.5);
xB.clearRect(0,0,cB.width,cB.height);xF.clearRect(0,0,cF.width,cF.height);
xB.globalCompositeOperation=xF.globalCompositeOperation='lighter';
var cX=Math.cos(rx*rad),sX=Math.sin(rx*rad),cY=Math.cos(ry*rad),sY=Math.sin(ry*rad);
function P3(R,ca,sa,cb,sb,th){var x=R*Math.cos(th),y=R*Math.sin(th);var x1=x*cb,z1=-x*sb;return [x1,y*ca-z1*sa,y*sa+z1*ca]}
function scr(p){var x=p[0],y=p[1],z=p[2];var x1=x*cY+z*sY,z1=-x*sY+z*cY;var y1=y*cX-z1*sX,z2=y*sX+z1*cX;var X=x1*S,Y=(y1+bob)*S,Z=z2*S,f=D/(D-Z);return [SW/2+X*f,SH*.42+(SH*.04+Y)*f,f]}
RINGS.forEach(function(g,gi){
var R=g.R*(.35+.65*e),ca=Math.cos(g.a*rad),sa=Math.sin(g.a*rad),cb=Math.cos(g.b*rad),sb=Math.sin(g.b*rad);
var head=t*g.v+gi*2,dir=g.v>0?1:-1,n=150,trail=2.6,A=e,prev=null;
for(var i=0;i<=n;i++){
var th=i/n*6.2832,loc=P3(R,ca,sa,cb,sb,th),sc=scr(loc);
if(prev){var ctx=(loc[2]+prev.z)/2>=0?xF:xB;
ctx.strokeStyle='rgba('+g.c+','+(.13*A)+')';ctx.lineWidth=dpr;ctx.beginPath();ctx.moveTo(prev.x*dpr,prev.y*dpr);ctx.lineTo(sc[0]*dpr,sc[1]*dpr);ctx.stroke();
var d=((head-th)*dir)%6.2832;if(d<0)d+=6.2832;
if(d<trail){var k=1-d/trail;ctx.strokeStyle='rgba('+g.c+','+(k*k*.95*A)+')';ctx.lineWidth=(1+k*3.2)*dpr*Math.min(1.3,sc[2]);ctx.beginPath();ctx.moveTo(prev.x*dpr,prev.y*dpr);ctx.lineTo(sc[0]*dpr,sc[1]*dpr);ctx.stroke()}}
prev={x:sc[0],y:sc[1],z:loc[2]};
}
var hl=P3(R,ca,sa,cb,sb,head),hs=scr(hl),hc=hl[2]>=0?xF:xB;
var gr=hc.createRadialGradient(hs[0]*dpr,hs[1]*dpr,0,hs[0]*dpr,hs[1]*dpr,16*dpr*hs[2]);
gr.addColorStop(0,'rgba(255,255,255,'+A+')');gr.addColorStop(.25,'rgba('+g.c+','+.8*A+')');gr.addColorStop(1,'rgba('+g.c+',0)');
hc.fillStyle=gr;hc.beginPath();hc.arc(hs[0]*dpr,hs[1]*dpr,16*dpr*hs[2],0,6.2832);hc.fill();
});
}
var visible=true;
if('IntersectionObserver' in window){new IntersectionObserver(function(en){visible=en[0].isIntersecting},{threshold:0}).observe(hero)}
function frame(now){
requestAnimationFrame(frame);
if(!visible||document.hidden)return;
if(MM_LOW){if(now-(frame._l||0)<32)return;frame._l=now}
var t=(now-t0)/1000;if(reduce)t=Math.max(t,INTRO+.01);
var e=easeOut(clamp(t/2.7));
scene.style.setProperty('--x',(1-e).toFixed(4));
tilt.x+=(tgt.x-tilt.x)*.06;tilt.y+=(tgt.y-tilt.y)*.06;
if(!drag.on)drag.yaw+=(0-drag.yaw)*.045;
var idle=reduce?0:Math.sin(t*.55)*7,idleP=reduce?0:Math.cos(t*.4)*2;
var ry=-17+(1-e)*-210+idle+tilt.y*15+drag.yaw,rx=17+(1-e)*36+idleP-tilt.x*9,bob=reduce?0:Math.sin(t*.9)*9;
var tf='scale('+S+') translateY('+bob+'px) rotateX('+rx+'deg) rotateY('+ry+'deg)';
scene.style.transform=tf;scene2.style.transform=tf;scene2.style.setProperty('--x',(1-e).toFixed(4));
scene.style.setProperty('--by',ry.toFixed(2));scene.style.setProperty('--bx',rx.toFixed(2));
glass.style.setProperty('--gp',clamp(50+Math.sin(t*.8)*30-ry*1.4,0,100).toFixed(1)+'%');
for(var i=0;i<cards.length;i++){cards[i].style.setProperty('--c',back(clamp((t-1.55-(+cards[i].dataset.i)*.16)/1.0)).toFixed(4))}
icon.style.setProperty('--c',back(clamp((t-1.55-5*.16)/1.0)).toFixed(4));
var stt=t-INTRO,step=0,sp=0;
if(stt>0){var k=stt/STEP;step=Math.floor(k)%NS;sp=k%1}
if(step!==cur)setStep(step);
if(step===0){flag('like',sp>.7,function(){h1.classList.add('mm-liked');wn.textContent='3'})}
if(step===1){
flag('alert',sp>.3,function(){screens[1].classList.add('mm-alert')});
flag('press',sp>.6,function(){screens[1].classList.add('mm-press');carts.forEach(function(c){c.textContent='1';c.classList.add('mm-pop');setTimeout(function(){c.classList.remove('mm-pop')},350)})});
}
if(step===2){carts.forEach(function(c){c.textContent='1'})}
if(step===3){
var v=1240+Math.round(48*easeOut(clamp((sp-.05)/.35)));
ptsBig.textContent=fmt(v);pn.textContent=fmt(v);
flag('redeem',sp>.65,function(){screens[3].classList.add('mm-redeemed')});
}
railItems.forEach(function(el,i){el.style.setProperty('--sp',(i===step?sp:(i<step?1:0)).toFixed(3))});
drawRings(t,e,rx,ry,bob);drawFx(t);
}
requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
}
