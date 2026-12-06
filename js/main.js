(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- nav ---------- */
  const nav = $('#nav');
  const fab = $('.wa-fab');
  const hero = $('.hero');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-solid', y > 40);
    fab.classList.toggle('is-on', y > hero.offsetHeight * 0.7);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('.nav__burger');
  const drawer = $('#drawer');
  const setDrawer = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט');
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    nav.classList.toggle('is-solid', open || scrollY > 40);
  };
  burger.addEventListener('click', () => setDrawer(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', drawer).forEach(a => a.addEventListener('click', () => setDrawer(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); burger.focus(); } });

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* ---------- hero panel crossfade ---------- */
  const slides = $$('.hero__panel img');
  if (slides.length > 1 && !reduce) {
    let i = 0;
    setInterval(() => {
      if (document.hidden || scrollY > innerHeight) return;
      slides[i].classList.remove('is-on');
      i = (i + 1) % slides.length;
      slides[i].classList.add('is-on');
    }, 5200);
  }

  /* ---------- embers ---------- */
  const canvas = $('.hero__embers');
  if (canvas && !reduce) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, parts = [], running = true, raf;
    const N = innerWidth < 700 ? 38 : 80;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (initial) => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 10,
      r: Math.random() * 1.8 + 0.5,
      vy: -(Math.random() * 0.9 + 0.35),
      vx: (Math.random() - 0.5) * 0.3,
      phase: Math.random() * Math.PI * 2,
      sway: Math.random() * 0.6 + 0.2,
      life: Math.random() * 0.5 + 0.5,
      hue: 18 + Math.random() * 26
    });
    resize();
    for (let i = 0; i < N; i++) parts.push(spawn(true));
    const tick = t => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t / 900 + p.phase) * p.sway * 0.4;
        const k = Math.max(0, Math.min(1, p.y / h));          // 1 at bottom, 0 at top
        const a = k * p.life * (0.55 + 0.45 * Math.sin(t / 180 + p.phase));
        if (p.y < -10 || a <= 0.01 && k < 0.15) Object.assign(p, spawn(false));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, `hsla(${p.hue},100%,70%,${a})`);
        g.addColorStop(0.35, `hsla(${p.hue},100%,55%,${a * 0.45})`);
        g.addColorStop(1, `hsla(${p.hue},100%,50%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2); ctx.fill();
      }
      if (running) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    addEventListener('resize', resize);
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    }).observe(hero);
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) raf = requestAnimationFrame(tick);
    });
  }

  /* ---------- band parallax ---------- */
  const band = $('.band'), bandImg = $('.band img');
  if (band && !reduce) {
    let ticking = false;
    const par = () => {
      const r = band.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        bandImg.style.transform = `translate3d(0,${p * -9}%,0)`;
      }
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(par); } }, { passive: true });
    par();
  }

  /* ---------- services: image follows cursor ---------- */
  const float = $('.svc__float');
  if (float && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false, loop;
    const follow = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      const rot = Math.max(-8, Math.min(8, (tx - x) * 0.05));
      float.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${on ? 1 : .85}) rotate(${rot - 2}deg)`;
      if (on || Math.abs(tx - x) > 0.5) loop = requestAnimationFrame(follow);
    };
    $$('.svc__row').forEach(row => {
      row.addEventListener('mouseenter', e => {
        const src = row.dataset.img;
        if (float.getAttribute('src') !== src) float.src = src;
        if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
        on = true; float.classList.add('is-on');
        cancelAnimationFrame(loop); loop = requestAnimationFrame(follow);
      });
      row.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
      row.addEventListener('mouseleave', () => { on = false; float.classList.remove('is-on'); });
    });
    // preload
    $$('.svc__row').forEach(r => { const i = new Image(); i.src = r.dataset.img; });
  }

  /* ---------- places strip: drag to scroll ---------- */
  const strip = $('.strip');
  if (strip && matchMedia('(pointer: fine)').matches) {
    let down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener('pointerdown', e => { down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add('is-drag'); }
      strip.scrollLeft = sl - dx;
    });
    addEventListener('pointerup', () => { down = false; strip.classList.remove('is-drag'); });
    strip.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
  }

  /* ---------- brief → WhatsApp / mail ---------- */
  const form = $('#brief');
  if (form) {
    const err = $('.brief__err', form);
    let via = 'wa';
    $$('button[type=submit]', form).forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));
    const fmtDate = v => { if (!v) return ''; const [y, m, d] = v.split('-'); return `${d}/${m}/${y}`; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form);
      const name = (f.get('name') || '').trim();
      if (!name) { err.textContent = 'איך קוראים לכם? נשמח לדעת למי לחזור.'; $('#f-name').focus(); return; }
      err.textContent = '';
      const lines = [
        `שלום יוני, אני ${name}.`,
        `אני מתכנן/ת ${f.get('type')} ואשמח לשמוע פרטים.`,
        f.get('date') && `תאריך משוער: ${fmtDate(f.get('date'))}`,
        f.get('guests') && `מספר אורחים: ${f.get('guests')}`,
        (f.get('place') || '').trim() && `מיקום: ${f.get('place').trim()}`,
        (f.get('notes') || '').trim() && `\n${f.get('notes').trim()}`
      ].filter(Boolean).join('\n');
      if (via === 'mail') {
        location.href = `mailto:info@sol-asado.com?subject=${encodeURIComponent(`פנייה מהאתר — ${f.get('type')}`)}&body=${encodeURIComponent(lines)}`;
      } else {
        window.open(`https://wa.me/972528058585?text=${encodeURIComponent(lines)}`, '_blank', 'noopener');
      }
    });
  }

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();
