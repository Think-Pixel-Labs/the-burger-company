/* Motion layer: reveal, parallax, tilt, magnetic, counters, drag rails, header + progress.
   Pure vanilla. Everything is skipped under prefers-reduced-motion except reveal (instant). */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- reveal on scroll + counters ---------- */
  function countUp(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const sep = el.dataset.sep === undefined;
    const fmt = (n) => (sep ? n.toLocaleString('en-IN') : String(n)) + suffix;
    if (reduce || !Number.isFinite(target)) { el.textContent = fmt(target); return; }
    const t0 = performance.now();
    const dur = 1600;
    (function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  const revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('in');
          if (e.target.hasAttribute('data-reveal')) { const d = Number(getComputedStyle(e.target).getPropertyValue('--d')) || 0; setTimeout(() => { e.target.style.transitionDelay = '0s'; }, 1000 + d * 90); }
          if (e.target.hasAttribute('data-count')) countUp(e.target);
          $$('[data-count]', e.target).forEach(countUp);
          revealIO.unobserve(e.target);
        }
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    : null;

  function observe(root = document) {
    const els = $$('[data-reveal], .split-lines, [data-count]', root).filter((el) => !el.classList.contains('in') && !el.__seen);
    for (const el of els) {
      el.__seen = true;
      if (!revealIO) { el.classList.add('in'); if (el.hasAttribute('data-count')) countUp(el); continue; }
      revealIO.observe(el);
    }
  }

  /* ---------- scroll handler: progress, header, to-top, parallax images ---------- */
  const header = $('#site-header');
  const bar = $('#scroll-progress');
  const toTop = $('#to-top');
  const menuBar = $('#menu-bar');
  const hasStickyBar = Boolean(document.querySelector('.menu-bar, .out-bar'));
  const parImgs = $$('[data-parallax-img]');
  let lastY = window.scrollY;
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (toTop) toTop.classList.toggle('is-on', y > 900);
    if (menuBar) menuBar.classList.toggle('is-stuck', menuBar.getBoundingClientRect().top <= (header ? header.offsetHeight + 1 : 0));
    if (header && !hasStickyBar) {
      const navOpen = $('#primary-nav') && $('#primary-nav').classList.contains('is-open');
      const down = y > lastY + 4;
      const up = y < lastY - 4;
      if (y < 160 || navOpen || up) header.classList.remove('is-hidden');
      else if (down && y > 320) header.classList.add('is-hidden');
    }
    lastY = y;
    if (!reduce) {
      for (const img of parImgs) {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight; // -1..1
        img.style.transform = `translate3d(0, ${(-p * 5).toFixed(2)}%, 0)`;
      }
    }
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- pointer effects (desktop only) ---------- */
  function bindPointerFx(root = document) {
    if (reduce || !finePointer) return;

    // tilt
    $$('[data-tilt]', root).forEach((el) => {
      if (el.__tilt) return; el.__tilt = true;
      const max = Number(el.dataset.tilt) || 5;
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.classList.add('is-tilting');
          el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-6px)`;
        });
      });
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });

    // magnetic buttons
    $$('[data-magnetic]', root).forEach((el) => {
      if (el.__mag) return; el.__mag = true;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = `translate(${(dx * 10).toFixed(1)}px, ${(dy * 8).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    // hero parallax
    $$('[data-parallax]', root).forEach((stage) => {
      if (stage.__par) return; stage.__par = true;
      const layers = $$('[data-depth]', stage);
      let raf = 0;
      const host = stage.closest('section') || stage;
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          for (const l of layers) {
            const d = Number(l.dataset.depth) || 0;
            l.style.translate = `${(nx * d).toFixed(1)}px ${(ny * d).toFixed(1)}px`;
          }
        });
      });
    });
  }

  /* ---------- drag-to-scroll rails ---------- */
  function bindDrag(el) {
    if (!el || el.__drag) return; el.__drag = true;
    let down = false, sx = 0, sl = 0, moved = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; sx = e.clientX; sl = el.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 5) { moved = true; el.style.scrollSnapType = 'none'; el.style.cursor = 'grabbing'; }
      el.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return; down = false; el.style.cursor = ''; el.style.scrollSnapType = '';
    });
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  /* ---------- fly-to-bag ---------- */
  function fly(fromEl, toEl) {
    if (reduce || !fromEl || !toEl) return;
    const a = fromEl.getBoundingClientRect();
    const b = toEl.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const clone = document.createElement('img');
    clone.src = fromEl.currentSrc || fromEl.src; clone.alt = ''; clone.className = 'fly';
    Object.assign(clone.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(clone);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = clone.animate([
      { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(.55) rotate(-12deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(20deg)`, opacity: .2 },
    ], { duration: 780, easing: 'cubic-bezier(.5,0,.3,1)' });
    anim.onfinish = () => {
      clone.remove();
      toEl.classList.remove('is-bump'); void toEl.offsetWidth; toEl.classList.add('is-bump');
    };
  }

  window.TBC_FX = { observe, bindPointerFx, bindDrag, fly, countUp, reduce };

  document.addEventListener('DOMContentLoaded', () => {
    observe();
    bindPointerFx();
    bindDrag($('#timeline-scroll'));
    requestAnimationFrame(onScroll);
    // split-lines headings: play once fonts are ready so the reveal doesn't jump
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
      document.documentElement.classList.add('fonts-ready');
    });
  });
})();
