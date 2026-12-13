/* V2.6 | GSAP image motion, native Web Animations fallback; no shared files edited. */
(() => {
    'use strict';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const active = new Map();
    const frames = {
        company: [
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 0 },
            { x: 0, y: -3, rx: 8, ry: -33, r: -3, s: .93, t: .24 },
            { x: 0, y: 0, rx: -7, ry: 29, r: 3, s: .95, t: .55 },
            { x: 0, y: -2, rx: 3, ry: -9, r: -1, s: .99, t: .77 },
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 1 }
        ],
        asoe: [
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 0 },
            { x: 0, y: -6, rx: 32, ry: 0, r: 0, s: .94, t: .25 },
            { x: 0, y: 3, rx: -24, ry: 8, r: 0, s: .95, t: .52 },
            { x: 0, y: -2, rx: 9, ry: -3, r: 0, s: .99, t: .76 },
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 1 }
        ],
        hse: [
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 0 },
            { x: 0, y: 0, rx: 0, ry: 0, r: -8, s: .86, t: .21 },
            { x: 0, y: -3, rx: 10, ry: 12, r: 7, s: .92, t: .48 },
            { x: 0, y: 0, rx: -3, ry: -6, r: -3, s: .97, t: .75 },
            { x: 0, y: 0, rx: 0, ry: 0, r: 0, s: 1, t: 1 }
        ]
    };
    const transform = f => `translate(${f.x}px, ${f.y}px) rotateX(${f.rx}deg) rotateY(${f.ry}deg) rotateZ(${f.r}deg) scale(${f.s})`;
    const shine = [{ opacity: 0, backgroundPosition: '100% 0%', offset: 0 }, { opacity: .8, backgroundPosition: '75% 0%', offset: .28 }, { opacity: .75, backgroundPosition: '20% 0%', offset: .66 }, { opacity: 0, backgroundPosition: '0% 0%', offset: 1 }];
    function stop(frame, token) {
        const a = active.get(frame);
        if (!a || (token && a !== token))
            return;
        active.delete(frame);
        clearTimeout(a.timer);
        if (a.timeline)
            a.timeline.kill();
        a.animations.forEach(anim => anim.cancel());
        // Only clear the properties that this isolated animation owns.
        a.stage.style.removeProperty('transform');
        a.stage.style.removeProperty('translate');
        a.stage.style.removeProperty('rotate');
        a.stage.style.removeProperty('scale');
        a.shine.style.removeProperty('opacity');
        a.shine.style.removeProperty('background-position');
        frame.classList.remove('mep-image-playing');
        a.button.removeAttribute('aria-disabled');
    }
    function play(frame, stage, light, button) {
        if (active.has(frame))
            return;
        const sequence = frames[frame.dataset.imageFx];
        if (!sequence)
            return;
        const g = window.gsap;
        const gsapReady = g && typeof g.timeline === 'function';
        const nativeReady = typeof stage.animate === 'function';
        if (!gsapReady && !nativeReady)
            return;
        const a = { stage, shine: light, button, animations: [], timeline: null, timer: null };
        active.set(frame, a);
        const done = () => stop(frame, a);
        const reduced = reduce.matches;
        const duration = reduced ? .5 : (frame.dataset.imageFx === 'company' ? 3.2 : 2.9);
        frame.classList.add('mep-image-playing');
        button.setAttribute('aria-disabled', 'true');
        a.timer = setTimeout(done, duration * 1000 + 700);
        try {
            if (gsapReady) {
                const tl = g.timeline({ onComplete: done });
                a.timeline = tl;
                if (!reduced) {
                    const vars = f => ({ x: f.x, y: f.y, rotationX: f.rx, rotationY: f.ry, rotation: f.r, scale: f.s });
                    tl.set(stage, vars(sequence[0]), 0);
                    sequence.slice(1).forEach((f, i) => tl.to(stage, { ...vars(f), duration: (f.t - sequence[i].t) * duration, ease: 'power2.inOut' }, sequence[i].t * duration));
                }
                const effects = reduced ? [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: 1 }] : shine;
                tl.set(light, { opacity: effects[0].opacity, ...(reduced ? {} : { backgroundPosition: effects[0].backgroundPosition }) }, 0);
                effects.slice(1).forEach((f, i) => tl.to(light, { opacity: f.opacity, ...(reduced ? {} : { backgroundPosition: f.backgroundPosition }), duration: (f.offset - effects[i].offset) * duration, ease: 'sine.inOut' }, effects[i].offset * duration));
            }
            else {
                if (!reduced)
                    a.animations.push(stage.animate(sequence.map(f => ({ transform: transform(f), offset: f.t, easing: 'ease-in-out' })), { duration: duration * 1000, fill: 'both' }));
                const effects = reduced ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }] : shine;
                a.animations.push(light.animate(effects, { duration: duration * 1000, fill: 'both', easing: 'ease-in-out' }));
                Promise.all(a.animations.map(anim => anim.finished)).then(done, done);
            }
        }
        catch (error) {
            done();
            console.warn('[MEP image animation] Original image retained.', error);
        }
    }
    function init() {
        document.querySelectorAll('.mep-image-fx[data-image-fx]').forEach(frame => {
            const stage = frame.querySelector('.mep-image-stage');
            const light = frame.querySelector('.mep-image-shine');
            const button = frame.querySelector('.mep-image-trigger');
            if (!stage || !light || !button || !frames[frame.dataset.imageFx])
                return;
            button.addEventListener('click', () => play(frame, stage, light, button));
            frame.classList.add('mep-image-ready');
        });
    }
    const stopAll = () => [...active.keys()].forEach(frame => stop(frame));
    document.addEventListener('visibilitychange', () => { if (document.hidden)
        stopAll(); });
    window.addEventListener('pagehide', stopAll);
    document.addEventListener('mep:animation-suspend', stopAll);
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            stopAll();
        }
    });
    if (reduce.addEventListener)
        reduce.addEventListener('change', stopAll);
    else if (reduce.addListener)
        reduce.addListener(stopAll);
    init();
})();
