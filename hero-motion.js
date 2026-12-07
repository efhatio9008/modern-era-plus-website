/* Modern Era Plus | Hero Typography V1.0
 * GSAP core + native click/tap event. No viewer, canvas, navigation or button hooks.
 * Native Web Animations is a fail-safe if the external GSAP CDN is unavailable.
 */
(() => {
  'use strict';
  const SELECTORS = [
    'main > .hero .hero-layout > .hero-copy > .eyebrow',
    'main > .hero .hero-layout > .hero-copy > h1',
    'main > .hero .hero-layout > .hero-copy > p.lead',
    'main > .page-hero > .container > .eyebrow',
    'main > .page-hero > .container > h1',
    'main > .page-hero > .container > p.lead',
    'main > .download-intro > .container > .download-kicker',
    'main > .download-intro > .container > h1',
    'main > .download-intro > .container > p'
  ].join(',');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Map();
  let targets = [];
  let observer;
  const fonts = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch',
    'fontVariant', 'fontKerning', 'fontFeatureSettings', 'fontVariationSettings',
    'letterSpacing', 'wordSpacing', 'textTransform', 'color', 'direction'];
  const isGsap = () => window.gsap && typeof window.gsap.timeline === 'function';

  function stop(el) {
    const active = running.get(el);
    if (!active) return;
    running.delete(el);
    if (active.timer) clearTimeout(active.timer);
    if (active.timeline) active.timeline.kill();
    active.animations.forEach(animation => animation.cancel());
    el.classList.remove('mep-hero-playing');
    active.layer.remove();
  }
  function stopAll() { [...running.keys()].forEach(stop); }

  // Measure the actual glyph positions, including existing <br>, accent spans,
  // and responsive line wrapping. Only the aria-hidden overlay moves.
  function makeLayer(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const pieces = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest('a,button,input,textarea,select,[aria-hidden="true"]')) continue;
      const computed = getComputedStyle(parent);
      if (computed.display === 'none' || computed.visibility === 'hidden') continue;
      const style = Object.fromEntries(fonts.map(key => [key, computed[key]]));
      for (const match of node.textContent.matchAll(/\S+/gu)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
        // Do not duplicate a word that the browser broke across multiple lines.
        // The original text stays visible if the exact overlay cannot be built.
        if (rects.length > 1) return null;
        if (rects.length === 1) pieces.push({ text: match[0], rect: rects[0], style });
      }
    }
    if (!pieces.length) return null;
    const layer = document.createElement('span');
    layer.className = 'mep-hero-motion-layer';
    layer.setAttribute('aria-hidden', 'true');
    el.append(layer);
    const origin = layer.getBoundingClientRect();
    const fragment = document.createDocumentFragment();
    const words = pieces.map(({text, rect, style}) => {
      const word = document.createElement('span');
      word.className = 'mep-hero-word';
      word.textContent = text;
      Object.assign(word.style, style, {
        left: `${rect.left - origin.left}px`,
        top: `${rect.top - origin.top}px`,
        lineHeight: `${rect.height}px`
      });
      fragment.append(word);
      return word;
    });
    layer.append(fragment);
    return { layer, words, animations: [], timeline: null, timer: null };
  }

  function play(el, replay = false) {
    if (reduced.matches || !el.isConnected) return;
    stop(el);
    if (!isGsap() && typeof Element.prototype.animate !== 'function') return;
    let active;
    try {
      active = makeLayer(el);
      if (!active) return;
      running.set(el, active);
      const { words } = active;
      const heading = el.tagName === 'H1';
      const small = !heading && el.tagName !== 'P';
      const shift = heading ? 17 : small ? 6 : 9;
      const amount = heading ? 0.36 : small ? 0.22 : 0.46;
      const stagger = { amount, from: replay ? 'center' : 'start' };
      const complete = () => { if (running.get(el) === active) stop(el); };
      // Safety net: a failed or interrupted animation cannot hide the real text.
      active.timer = setTimeout(complete, 3200);
      if (isGsap()) {
        const gsap = window.gsap;
        el.classList.add('mep-hero-playing');
        const tl = gsap.timeline({ onComplete: complete });
        active.timeline = tl;
        gsap.set(words, { transformPerspective: 480 });
        if (replay) {
          tl.to(words, {
            y: -shift, x: i => (i % 2 ? 1 : -1) * (heading ? 5 : 2),
            rotationX: heading ? -32 : -18, rotationZ: i => heading ? (i % 2 ? 3 : -3) : 0,
            scale: heading ? 1.07 : 1.025, opacity: 0.38,
            duration: 0.22, stagger, ease: 'power2.out'
          }).to(words, {
            y: 0, x: 0, rotationX: 0, rotationZ: 0, scale: 1, opacity: 1,
            duration: 0.58, stagger: { amount: amount * 0.65, from: 'center' }, ease: 'back.out(1.4)'
          }, '-=0.10');
        } else {
          tl.fromTo(words, {
            y: shift, x: i => heading ? (i % 2 ? 6 : -6) : 0,
            rotationX: heading ? 48 : 22, scale: heading ? 0.94 : 1,
            opacity: 0, clipPath: 'inset(100% -12% 0 -12%)'
          }, {
            y: 0, x: 0, rotationX: 0, scale: 1, opacity: 1,
            clipPath: 'inset(-20% -12% -20% -12%)',
            duration: heading ? 0.78 : 0.52, stagger, ease: 'power3.out', immediateRender: true
          });
        }
      } else {
        // No third-party dependency is allowed to make the website unusable.
        const n = words.length;
        const duration = replay ? 780 : heading ? 780 : 520;
        active.animations = words.map((word, i) => {
          const index = replay ? Math.abs(i - (n - 1) / 2) * 2 : i;
          const delay = n > 1 ? index / (n - 1) * amount * 1000 : 0;
          const normal = {transform: 'perspective(480px) translate(0,0) rotateX(0) scale(1)', opacity: 1};
          const frames = replay ? [normal, {
            transform: `perspective(480px) translateY(-${shift}px) rotateX(-28deg) scale(${heading ? 1.07 : 1.025})`,
            opacity: .38, offset: .30
          }, normal] : [{
            transform: `perspective(480px) translateY(${shift}px) rotateX(${heading ? 48 : 22}deg) scale(${heading ? .94 : 1})`, opacity: 0,
            clipPath: 'inset(100% -12% 0 -12%)'
          }, {...normal, clipPath: 'inset(-20% -12% -20% -12%)'}];
          return word.animate(frames, {duration, delay, fill:'both', easing:'cubic-bezier(.22,.61,.36,1)'});
        });
        el.classList.add('mep-hero-playing');
        Promise.all(active.animations.map(animation => animation.finished)).then(complete, () => {});
      }
    } catch (error) {
      stop(el);
      if (active && active.layer.isConnected) active.layer.remove();
      el.classList.remove('mep-hero-playing');
      console.warn('[MEP hero motion] Original text retained.', error);
    }
  }

  function wire(el) {
    el.classList.add('mep-hero-motion');
    if (!reduced.matches) el.tabIndex = 0;
    el.addEventListener('click', event => {
      if (event.target.closest('a,button,input,textarea,select')) return;
      const selected = window.getSelection();
      if (selected && !selected.isCollapsed && el.contains(selected.anchorNode)) return;
      play(el, true);
    });
    el.addEventListener('keydown', event => {
      if (event.target !== el || !['Enter', ' '].includes(event.key) || event.repeat || reduced.matches) return;
      event.preventDefault();
      play(el, true);
    });
  }

  function enter() {
    if (reduced.matches) return;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          if (!running.has(entry.target)) play(entry.target);
        });
      }, {threshold: 0.12});
      targets.forEach(el => observer.observe(el));
    } else targets.forEach(el => play(el));
  }

  function init() {
    targets = [...document.querySelectorAll(SELECTORS)];
    if (!targets.length) return;
    targets.forEach(wire);
    // app.js has already filled the dynamic capability title and description
    // before DOMContentLoaded. Wait briefly for GSAP, without hiding any text.
    const start = () => requestAnimationFrame(enter);
    const script = document.getElementById('mep-gsap-core');
    if (isGsap() || !script) start();
    else {
      let started = false;
      const ready = () => { if (!started) { started = true; start(); } };
      script.addEventListener('load', ready, {once: true});
      script.addEventListener('error', ready, {once: true});
      setTimeout(ready, 900);
    }
    window.addEventListener('resize', stopAll, {passive:true});
    window.addEventListener('pagehide', stopAll);
    reduced.addEventListener('change', () => {
      stopAll();
      if (observer) observer.disconnect();
      targets.forEach(el => {
        if (reduced.matches) el.removeAttribute('tabindex');
        else el.tabIndex = 0;
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
