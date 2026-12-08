/* Modern Era Plus | Hero Reveal + Tap Bounce V1.2
 * Entry reveals remain unchanged. Manual click/tap moves the entire
 * original text block vertically, without splitting, rotation or scaling.
 * GSAP + native click/tap, with Web Animations fallback.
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
  const originalTabs = new Map();
  let targets = [], observer, bouncing = null;
  const isGsap = () => window.gsap && typeof window.gsap.timeline === 'function';
  const supportsClip = window.CSS && CSS.supports('clip-path', 'inset(-15% 100% -15% -5%)');
  const closed = 'inset(-15% 100% -15% -5%)';
  const open = 'inset(-15% -5% -15% -5%)';

  function stop(el) {
    const active = running.get(el);
    if (!active) return;
    running.delete(el);
    if (bouncing === el) bouncing = null;
    clearTimeout(active.timer);
    if (active.timeline) active.timeline.kill();
    if (active.animation) active.animation.cancel();
    // Restore only the animated properties, not unrelated inline styles.
    if (active.saved) for (const [name, value, priority] of active.saved) {
      if (value) el.style.setProperty(name, value, priority);
      else el.style.removeProperty(name);
    }
    el.classList.remove('mep-hero-playing');
  }
  function stopAll() { [...running.keys()].forEach(stop); }

  function play(el) {
    if (reduced.matches || !el.isConnected) return;
    if (el.querySelector('a,button,input,textarea,select,[contenteditable="true"]')) return;
    stop(el);
    if (!isGsap() && typeof el.animate !== 'function') return;
    const heading = el.tagName === 'H1';
    const paragraph = el.tagName === 'P';
    const duration = heading ? .72 : paragraph ? .58 : .45;
    const delay = heading ? .09 : paragraph ? .19 : 0;
    const computed = getComputedStyle(el);
    const opacity = Number(computed.opacity);
    if (!Number.isFinite(opacity) || opacity <= 0) return;
    // Only use a horizontal reveal if the heading has no existing clip.
    // Paragraphs and eyebrow text fade as intact original blocks.
    const wipe = heading && supportsClip && computed.clipPath === 'none';
    const visible = {opacity};
    const hidden = {opacity: 0};
    if (wipe) { visible.clipPath = open; hidden.clipPath = closed; }
    const active = {timer: null, timeline: null, animation: null, saved: null};
    running.set(el, active);
    const complete = () => { if (running.get(el) === active) stop(el); };
    active.timer = setTimeout(complete, 2200);
    try {
      el.classList.add('mep-hero-playing');
      if (isGsap()) {
        active.saved = ['opacity', ...(wipe ? ['clip-path'] : [])].map(name =>
          [name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)]);
        const tl = window.gsap.timeline({onComplete: complete});
        active.timeline = tl;
        tl.fromTo(el, hidden, {...visible, duration, delay, ease: 'power2.out', immediateRender: true});
      } else {
        active.animation = el.animate([hidden, visible], {
          duration: duration * 1000,
          delay: delay * 1000, fill: 'both', easing: 'ease-out'
        });
        active.animation.finished.then(complete, () => {});
      }
    } catch (error) {
      stop(el);
      console.warn('[MEP hero reveal] Original text retained.', error);
    }
  }

  // Bounce the intact block. Vertical motion only; no letter overlap,
  // line wrapping, layout shifts, opacity changes or model interactions.
  function bounce(el) {
    if (reduced.matches || !el.isConnected) return;
    if (observer) observer.unobserve(el);
    if (bouncing) stop(bouncing);
    stop(el);
    if (!isGsap() && typeof el.animate !== 'function') return;
    const computed = getComputedStyle(el);
    if (Number(computed.opacity) <= 0) return;
    const rect = el.getBoundingClientRect();
    // Bound the jump by the available space above the block. Keep a
    // small separation from the preceding visible sibling.
    let gap = Infinity;
    let previous = el.previousElementSibling;
    while (previous) {
      const box = previous.getBoundingClientRect();
      if (box.width && box.height && getComputedStyle(previous).visibility !== 'hidden') {
        gap = rect.top - box.bottom;
        break;
      }
      previous = previous.previousElementSibling;
    }
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const desired = el.tagName === 'H1' ? (mobile ? 9 : 12) : (mobile ? 6 : 8);
    const height = Math.max(0, Math.min(desired, gap - 2));
    if (height < 1) return;
    const base = computed.transform === 'none' ? '' : ' ' + computed.transform;
    const transformAt = y => `translateY(${y}px)${base}`;
    const active = {timer: null, timeline: null, animation: null, saved: null};
    running.set(el, active);
    bouncing = el;
    const complete = () => { if (running.get(el) === active) stop(el); };
    active.timer = setTimeout(complete, 1500);
    try {
      el.classList.add('mep-hero-playing');
      if (isGsap()) {
        active.saved = [['transform', el.style.getPropertyValue('transform'), el.style.getPropertyPriority('transform')]];
        const motion = {y: 0};
        const paint = () => { el.style.transform = transformAt(motion.y); };
        const tl = window.gsap.timeline({onComplete: complete});
        active.timeline = tl;
        tl.to(motion, {y: -height, duration: .18, ease: 'power2.out', onUpdate: paint})
          .to(motion, {y: 0, duration: .20, ease: 'power2.in', onUpdate: paint})
          .to(motion, {y: -height * .28, duration: .12, ease: 'power1.out', onUpdate: paint})
          .to(motion, {y: 0, duration: .16, ease: 'power2.inOut', onUpdate: paint});
      } else {
        active.animation = el.animate([
          {transform: transformAt(0), offset: 0, easing: 'ease-out'},
          {transform: transformAt(-height), offset: .18/.66, easing: 'ease-in'},
          {transform: transformAt(0), offset: .38/.66, easing: 'ease-out'},
          {transform: transformAt(-height*.28), offset: .50/.66, easing: 'ease-in-out'},
          {transform: transformAt(0), offset: 1}
        ], {duration: 660, fill: 'both'});
        active.animation.finished.then(complete, () => {});
      }
    } catch (error) {
      stop(el);
      console.warn('[MEP hero bounce] Original text retained.', error);
    }
  }

  function setKeyboard(el) {
    if (!reduced.matches) el.tabIndex = 0;
    else if (originalTabs.get(el) === null) el.removeAttribute('tabindex');
    else el.setAttribute('tabindex', originalTabs.get(el));
  }
  function wire(el) {
    originalTabs.set(el, el.getAttribute('tabindex'));
    el.classList.add('mep-hero-motion');
    setKeyboard(el);
    el.addEventListener('click', event => {
      if (event.target.closest('a,button,input,textarea,select')) return;
      const selected = window.getSelection();
      if (selected && !selected.isCollapsed && el.contains(selected.anchorNode)) return;
      bounce(el);
    });
    el.addEventListener('keydown', event => {
      if (event.target !== el || !['Enter', ' '].includes(event.key) || event.repeat || reduced.matches) return;
      event.preventDefault();
      bounce(el);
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
    const start = () => requestAnimationFrame(enter);
    const script = document.getElementById('mep-gsap-core');
    if (isGsap() || !script) start();
    else {
      let started = false;
      const ready = () => { if (!started) { started = true; start(); } };
      script.addEventListener('load', ready, {once:true});
      script.addEventListener('error', ready, {once:true});
      setTimeout(ready, 900);
    }
    window.addEventListener('resize', stopAll, {passive:true});
    window.addEventListener('pagehide', stopAll);
    const onReduced = () => {
      stopAll();
      if (observer) observer.disconnect();
      targets.forEach(setKeyboard);
    };
    if (reduced.addEventListener) reduced.addEventListener('change', onReduced);
    else if (reduced.addListener) reduced.addListener(onReduced);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
