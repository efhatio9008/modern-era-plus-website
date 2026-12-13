/* Modern Era Plus | Hero Reveal + Kinetic Type V1.3
 * Entry reveals remain unchanged. Click/tap temporarily separates
 * letters and words into measured visual fragments, then reassembles them.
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
    let suspended = false;
    // iPadOS may report a desktop Macintosh user agent.
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const isGsap = () => window.gsap && typeof window.gsap.timeline === 'function';
    const supportsClip = window.CSS && CSS.supports('clip-path', 'inset(-15% 100% -15% -5%)');
    const closed = 'inset(-15% 100% -15% -5%)';
    const open = 'inset(-15% -5% -15% -5%)';
    function stop(el) {
        const active = running.get(el);
        if (!active)
            return;
        running.delete(el);
        if (bouncing === el)
            bouncing = null;
        clearTimeout(active.timer);
        if (active.timeline)
            active.timeline.kill();
        if (active.animation)
            active.animation.cancel();
        if (active.animations)
            active.animations.forEach(a => a.cancel());
        if (active.layer)
            active.layer.remove();
        // Restore only the animated properties, not unrelated inline styles.
        if (active.saved)
            for (const [name, value, priority] of active.saved) {
                if (value)
                    el.style.setProperty(name, value, priority);
                else
                    el.style.removeProperty(name);
            }
        el.classList.remove('mep-hero-playing');
    }
    function stopAll() { [...running.keys()].forEach(stop); }
    function play(el) {
        if (suspended || document.hidden || reduced.matches || !el.isConnected)
            return;
        if (el.querySelector('a,button,input,textarea,select,[contenteditable="true"]'))
            return;
        stop(el);
        if (!isGsap() && typeof el.animate !== 'function')
            return;
        const heading = el.tagName === 'H1';
        const paragraph = el.tagName === 'P';
        const duration = heading ? .72 : paragraph ? .58 : .45;
        const delay = heading ? .09 : paragraph ? .19 : 0;
        const computed = getComputedStyle(el);
        const opacity = Number(computed.opacity);
        if (!Number.isFinite(opacity) || opacity <= 0)
            return;
        // Only use a horizontal reveal if the heading has no existing clip.
        // Paragraphs and eyebrow text fade as intact original blocks.
        const wipe = !appleMobile && heading && supportsClip && computed.clipPath === 'none';
        const visible = { opacity };
        const hidden = { opacity: appleMobile ? opacity * .72 : 0 };
        if (wipe) {
            visible.clipPath = open;
            hidden.clipPath = closed;
        }
        const active = { timer: null, timeline: null, animation: null, saved: null };
        running.set(el, active);
        const complete = () => { if (running.get(el) === active)
            stop(el); };
        active.timer = setTimeout(complete, 2200);
        try {
            el.classList.add('mep-hero-playing');
            if (isGsap()) {
                active.saved = ['opacity', ...(wipe ? ['clip-path'] : [])].map(name => [name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)]);
                const tl = window.gsap.timeline({ onComplete: complete });
                active.timeline = tl;
                tl.fromTo(el, hidden, { ...visible, duration, delay, ease: 'power2.out', immediateRender: true });
            }
            else {
                active.animation = el.animate([hidden, visible], {
                    duration: duration * 1000,
                    delay: delay * 1000, fill: 'both', easing: 'ease-out'
                });
                active.animation.finished.then(complete, () => { });
            }
        }
        catch (error) {
            stop(el);
            console.warn('[MEP hero reveal] Original text retained.', error);
        }
    }
    // Click-only kinetic type. Measure the live text instead of wrapping or
    // rewriting it: original spacing, links, dynamic service IDs and layout stay intact.
    // Headings split into graphemes; longer descriptions into words.
    function fragments(el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const result = [];
        const heading = el.tagName === 'H1';
        const segmenter = heading && typeof Intl.Segmenter === 'function'
            ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
        const range = document.createRange();
        let node;
        while ((node = walker.nextNode())) {
            const text = node.nodeValue;
            if (!text.trim())
                continue;
            const style = getComputedStyle(node.parentElement);
            if (style.visibility === 'hidden' || style.display === 'none')
                continue;
            let parts;
            if (segmenter)
                parts = Array.from(segmenter.segment(text), p => [p.segment, p.index]);
            else if (heading) {
                let index = 0;
                parts = Array.from(text, s => { const p = [s, index]; index += s.length; return p; });
            }
            else
                parts = Array.from(text.matchAll(/\S+/gu), m => [m[0], m.index]);
            for (const [part, index] of parts) {
                if (!part.trim())
                    continue;
                range.setStart(node, index);
                range.setEnd(node, index + part.length);
                const boxes = Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0);
                // Do not approximate a word split across two lines. Use graphemes instead.
                if (boxes.length > 1) {
                    let pos = index;
                    for (const ch of Array.from(part)) {
                        range.setStart(node, pos);
                        pos += ch.length;
                        range.setEnd(node, pos);
                        const r = range.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0)
                            result.push({ text: ch, rect: r, style });
                    }
                }
                else if (boxes.length === 1)
                    result.push({ text: part, rect: boxes[0], style });
            }
        }
        return result;
    }
    function bounce(el) {
        if (suspended || document.hidden || reduced.matches || !el.isConnected)
            return;
        if (el.querySelector('a,button,input,textarea,select,[contenteditable="true"]'))
            return;
        if (observer)
            observer.unobserve(el);
        if (bouncing)
            stop(bouncing);
        stop(el);
        if (!isGsap() && typeof el.animate !== 'function')
            return;
        const opacity = Number(getComputedStyle(el).opacity);
        if (!Number.isFinite(opacity) || opacity <= 0)
            return;
        const pieces = fragments(el);
        if (!pieces.length || pieces.length > 400)
            return;
        const rect = el.getBoundingClientRect();
        const mobile = window.matchMedia('(max-width: 767px)').matches;
        const layer = document.createElement('div');
        layer.className = 'mep-kinetic-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.opacity = String(opacity);
        // The existing site applies html { zoom: .75 }. DOM Range returns
        // viewport coordinates, whereas fixed CSS offsets use unzoomed units.
        // Calibrate with the actual overlay rather than assuming a screen size.
        Object.assign(layer.style, { left: '0px', top: '0px', width: '100px', height: '100px', visibility: 'hidden' });
        document.body.appendChild(layer);
        const probe = layer.getBoundingClientRect();
        const zoom = probe.width / 100 || 1;
        layer.remove();
        layer.style.removeProperty('visibility');
        const px = n => (n / zoom) + 'px';
        // Keep the animation within the clicked text region, not neighbouring
        // content or the offshore viewer. The overlay never participates in layout.
        const top = Math.min(rect.top, ...pieces.map(p => p.rect.top));
        const bottom = Math.max(rect.bottom, ...pieces.map(p => p.rect.bottom));
        Object.assign(layer.style, { left: px(rect.left - probe.left), top: px(top - probe.top), width: px(rect.width), height: px(bottom - top) });
        const atoms = [];
        for (let i = 0; i < pieces.length; i++) {
            const { text, rect: r, style } = pieces[i];
            const slot = document.createElement('span');
            slot.className = 'mep-kinetic-slot';
            // Non-overlapping horizontal slots; separate rows may use their own
            // line space. Shrink + flip inside each slot, never drift into next word.
            const neighbors = pieces.filter(p => Math.abs(p.rect.top - r.top) < 3 && p.rect.left > r.left + .1);
            const nextLeft = Math.min(Infinity, ...neighbors.map(p => p.rect.left));
            const width = Math.max(1, Math.min(r.width, nextLeft - r.left));
            const font = parseFloat(style.fontSize) || 16;
            const line = parseFloat(style.lineHeight) || font * 1.15;
            const pad = Math.max(0, Math.min((line - r.height / zoom) / 2, font * .16));
            Object.assign(slot.style, { left: px(r.left - rect.left), top: px(r.top - top - pad * zoom), width: px(width), height: px(r.height + 2 * pad * zoom) });
            const atom = document.createElement('span');
            atom.className = 'mep-kinetic-atom';
            atom.textContent = text;
            Object.assign(atom.style, { top: pad + 'px', height: px(r.height), lineHeight: px(r.height),
                fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
                fontStyle: style.fontStyle, fontStretch: style.fontStretch, letterSpacing: style.letterSpacing,
                fontVariant: style.fontVariant, textTransform: style.textTransform, color: style.color,
                textShadow: style.textShadow });
            slot.appendChild(atom);
            layer.appendChild(slot);
            // Alternating up/down, 3D shutter and contraction create a separated
            // look without enlarging pieces or pushing words into one another.
            const sign = i % 2 ? -1 : 1;
            const scale = el.tagName === 'H1' ? .64 : .75;
            const y = sign * Math.max(0, Math.min(mobile ? 12 : 19, font * .29, r.height / zoom * (1 - scale) / 2 + pad - 1));
            const twist = sign * (i % 3 === 0 ? 67 : 49);
            atoms.push({ el: atom, y, twist, scale, delay: Math.min(.28, i * .012) });
        }
        const active = { timer: null, timeline: null, animation: null, animations: [], layer,
            saved: [['opacity', el.style.getPropertyValue('opacity'), el.style.getPropertyPriority('opacity')]] };
        running.set(el, active);
        bouncing = el;
        const complete = () => { if (running.get(el) === active)
            stop(el); };
        active.timer = setTimeout(complete, 1800);
        try {
            document.body.appendChild(layer);
            el.classList.add('mep-hero-playing');
            // Keep the original in layout and accessible; pointer/keyboard events
            // continue to work on it, even during the temporary visual overlay.
            el.style.setProperty('opacity', '0', 'important');
            if (isGsap()) {
                const tl = window.gsap.timeline({ onComplete: complete });
                active.timeline = tl;
                for (const a of atoms) {
                    tl.fromTo(a.el, { y: 0, rotationY: 0, scale: 1, opacity: 1 }, { y: a.y, rotationY: a.twist, scale: a.scale, opacity: .78, duration: .23, ease: 'power3.out' }, a.delay)
                        .to(a.el, { y: -a.y * .22, rotationY: -a.twist * .30, scale: .92, opacity: .9, duration: .24, ease: 'power2.inOut' }, a.delay + .23)
                        .to(a.el, { y: 0, rotationY: 0, scale: 1, opacity: 1, duration: .32, ease: 'power3.out' }, a.delay + .47);
                }
            }
            else {
                const transform = (y, r, s) => `translateY(${y}px) rotateY(${r}deg) scale(${s})`;
                for (const a of atoms)
                    active.animations.push(a.el.animate([
                        { transform: transform(0, 0, 1), opacity: 1, offset: 0, easing: 'ease-out' },
                        { transform: transform(a.y, a.twist, a.scale), opacity: .78, offset: .23 / .79, easing: 'ease-in-out' },
                        { transform: transform(-a.y * .22, -a.twist * .30, .92), opacity: .9, offset: .47 / .79, easing: 'ease-out' },
                        { transform: transform(0, 0, 1), opacity: 1, offset: 1 }
                    ], { duration: 790, delay: a.delay * 1000, fill: 'both' }));
                Promise.all(active.animations.map(a => a.finished)).then(complete, () => { });
            }
        }
        catch (error) {
            stop(el);
            console.warn('[MEP kinetic type] Original text retained.', error);
        }
    }
    function setKeyboard(el) {
        if (!reduced.matches)
            el.tabIndex = 0;
        else if (originalTabs.get(el) === null)
            el.removeAttribute('tabindex');
        else
            el.setAttribute('tabindex', originalTabs.get(el));
    }
    function wire(el) {
        originalTabs.set(el, el.getAttribute('tabindex'));
        el.classList.add('mep-hero-motion');
        setKeyboard(el);
        el.addEventListener('click', event => {
            if (event.target.closest('a,button,input,textarea,select'))
                return;
            const selected = window.getSelection();
            if (selected && !selected.isCollapsed && el.contains(selected.anchorNode))
                return;
            bounce(el);
        });
        el.addEventListener('keydown', event => {
            if (event.target !== el || !['Enter', ' '].includes(event.key) || event.repeat || reduced.matches)
                return;
            event.preventDefault();
            bounce(el);
        });
    }
    function enter() {
        if (suspended || document.hidden || reduced.matches)
            return;
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting)
                        return;
                    observer.unobserve(entry.target);
                    if (!running.has(entry.target))
                        play(entry.target);
                });
            }, { threshold: 0.12 });
            targets.forEach(el => observer.observe(el));
        }
        else
            targets.forEach(el => play(el));
    }
    function init() {
        targets = [...document.querySelectorAll(SELECTORS)];
        if (!targets.length)
            return;
        targets.forEach(wire);
        const start = () => requestAnimationFrame(enter);
        const script = document.getElementById('mep-gsap-core');
        if (isGsap() || !script)
            start();
        else {
            let started = false;
            const ready = () => { if (!started) {
                started = true;
                start();
            } };
            script.addEventListener('load', ready, { once: true });
            script.addEventListener('error', ready, { once: true });
            setTimeout(ready, 900);
        }
        window.addEventListener('resize', stopAll, { passive: true });
        window.addEventListener('scroll', () => { if (bouncing)
            stop(bouncing); }, { passive: true, capture: true });
        // Stop only our own animations before the page can be frozen or cached.
        function suspend() {
            suspended = true;
            observer?.disconnect();
            stopAll();
            document.dispatchEvent(new Event('mep:animation-suspend'));
        }
        function resume() {
            stopAll();
            suspended = false;
        }
        window.addEventListener('pagehide', suspend);
        window.addEventListener('pageshow', event => {
            if (event.persisted) {
                resume();
            }
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                suspend();
            } else {
                resume();
            }
        });
        // Clean up before ordinary same-tab navigation, including fast taps.
        document.addEventListener('click', event => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey
                || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }
            const link = event.target.closest?.('a[href]');
            if (!link || link.hasAttribute('download')
                || (link.target && link.target !== '_self')) {
                return;
            }
            const url = new URL(link.href, location.href);
            if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)
                || (url.pathname === location.pathname && url.search === location.search)) {
                return;
            }
            // Do not suspend permanently if another handler cancels navigation.
            stopAll();
            document.dispatchEvent(new Event('mep:animation-suspend'));
        });
        const onReduced = () => {
            stopAll();
            if (observer)
                observer.disconnect();
            targets.forEach(setKeyboard);
        };
        if (reduced.addEventListener)
            reduced.addEventListener('change', onReduced);
        else if (reduced.addListener)
            reduced.addListener(onReduced);
    }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', init, { once: true });
    else
        init();
})();
