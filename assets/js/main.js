/* -----------------------------------------------------------
   Integrative Network Modelling Lab — interaction script
   - Signalling-network canvas background
   - Scroll-triggered reveals
   - Subtle nav shrink, hero parallax
----------------------------------------------------------- */

(() => {
  'use strict';

  /* ---------- year ---------- */
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- nav scrolled state ---------- */
  const nav = document.getElementById('nav');
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 30);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('in'), i * 40);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- signalling-network canvas ---------- */
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = 1;
  let nodes = [];
  let mouse = { x: -9999, y: -9999, active: false };

  const NODE_COUNT = () => {
    const area = W * H;
    const base = Math.round(area / 16000);
    return Math.max(36, Math.min(110, base));
  };

  const palette = {
    edge: 'rgba(79, 209, 197, 0.22)',
    edgeHot: 'rgba(125, 211, 252, 0.55)',
    node: 'rgba(159, 232, 224, 0.9)',
    nodeCore: 'rgba(34, 211, 238, 1)',
    pulse: 'rgba(245, 176, 65, 0.9)',
  };

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    initNodes();
  }

  function initNodes() {
    const n = NODE_COUNT();
    nodes = new Array(n).fill(0).map(() => {
      const r = 1.2 + Math.random() * 2.2;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r,
        phase: Math.random() * Math.PI * 2,
        freq: 0.6 + Math.random() * 1.2,
      };
    });
  }

  function step() {
    ctx.clearRect(0, 0, W, H);

    // edges
    const maxDist = Math.min(170, Math.sqrt(W * H) / 9);
    const maxDist2 = maxDist * maxDist;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > maxDist2) continue;
        const alpha = 1 - d2 / maxDist2;
        ctx.strokeStyle = `rgba(79, 209, 197, ${alpha * 0.28})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // mouse halo edges
    if (mouse.active) {
      const MR = 160, MR2 = MR * MR;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const dx = a.x - mouse.x, dy = a.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > MR2) continue;
        const alpha = 1 - d2 / MR2;
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.6})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }

    // nodes
    const t = performance.now() * 0.001;
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20;
      if (p.y > H + 20) p.y = -20;

      // mild mouse repulsion / attraction
      if (mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 140 && d > 0) {
          const force = (140 - d) / 140 * 0.35;
          p.x += (dx / d) * force;
          p.y += (dy / d) * force;
        }
      }

      const glow = 0.6 + 0.4 * Math.sin(t * p.freq + p.phase);
      const radius = p.r * (0.85 + glow * 0.3);

      ctx.beginPath();
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 6);
      grad.addColorStop(0, `rgba(34, 211, 238, ${0.25 * glow})`);
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.arc(p.x, p.y, radius * 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.fillStyle = palette.node;
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.fillStyle = palette.nodeCore;
      ctx.arc(p.x, p.y, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reduceMotion) requestAnimationFrame(step);
  }

  resize();
  window.addEventListener('resize', () => {
    clearTimeout(resize._t);
    resize._t = setTimeout(resize, 150);
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; });
  // Track over the hero section generally
  const heroEl = document.querySelector('.hero');
  if (heroEl) {
    heroEl.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    });
    heroEl.addEventListener('mouseleave', () => { mouse.active = false; });
  }

  if (reduceMotion) {
    // static render
    step();
  } else {
    requestAnimationFrame(step);
  }

  /* ---------- hero parallax on hero-inner ---------- */
  const heroInner = document.querySelector('.hero-inner');
  if (heroInner && !reduceMotion) {
    window.addEventListener('scroll', () => {
      const y = Math.min(window.scrollY, 600);
      heroInner.style.transform = `translateY(${y * 0.12}px)`;
      heroInner.style.opacity = String(Math.max(0, 1 - y / 520));
    }, { passive: true });
  }
})();
