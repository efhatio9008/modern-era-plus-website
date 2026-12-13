/* V2.7 | One-shot SVG bird flock, with GSAP and native fallback. */
(() => {
    'use strict';

    const header = document.querySelector('.site-header');
    const main = document.querySelector('main');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const birdArt = `<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false">
        <path class="mep-bird-wing" fill="currentColor" d="M32 21Q19 1 2 4Q12 9 18 21L30 25Q44 4 62 3Q49 13 44 23L34 26Z"/>
        <path fill="currentColor" d="M17 23L29 19Q40 15 48 20L55 22L48 25Q36 31 25 25L17 28Z"/>
    </svg>`;
    let layer = null;
    let animations = [];
    let timer = null;

    if (!header || !main || document.getElementById('experience')) {
        return;
    }

    // Place the bird button beside the seasonal snowfall control.
    const controls = document.createElement('div');
    controls.className = 'mep-bird-controls';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mep-bird-trigger';
    button.innerHTML = birdArt;
    button.setAttribute('aria-label', 'Play flying birds animation');
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Flying birds';
    controls.append(button);
    const seasonalBanner = document.getElementById('mep-christmas');
    const snowfallToggle = seasonalBanner?.querySelector('.mep-xmas-toggle');

    if (snowfallToggle) {
        seasonalBanner.classList.add('mep-birds-inline');
        snowfallToggle.insertAdjacentElement('afterend', controls);
    } else {
        header.insertAdjacentElement('afterend', controls);
    }

    // Remove every animation and overlay after playback or navigation.
    function stop() {
        clearTimeout(timer);
        animations.forEach(animation => {
            if (typeof animation.kill === 'function') {
                animation.kill();
            } else {
                animation.cancel();
            }
        });
        animations = [];
        layer?.remove();
        layer = null;
        button.setAttribute('aria-pressed', 'false');
    }

    function play() {
        if (layer) {
            return;
        }
        const width = document.documentElement.clientWidth;
        const height = window.innerHeight;
        const mobile = width <= 900;
        const count = reducedMotion.matches ? 1 : (mobile ? 5 : 7);
        const duration = reducedMotion.matches ? .6 : 3.6;
        const spacing = reducedMotion.matches ? 0 : .19;
        layer = document.createElement('div');
        layer.className = 'mep-bird-layer';
        layer.setAttribute('aria-hidden', 'true');
        document.body.append(layer);
        button.setAttribute('aria-pressed', 'true');

        for (let index = 0; index < count; index += 1) {
            const bird = document.createElement('div');
            const size = (mobile ? 46 : 70) + (index % 3) * 7;
            const start = -size - 12;
            const end = width + size;
            const rise = Math.min(height * .16, 110);
            bird.className = 'mep-flying-bird';
            bird.innerHTML = birdArt;
            bird.style.width = `${size}px`;
            bird.style.top = `${Math.max(10, height * .32 + (index % 4) * 24)}px`;
            bird.style.transform = `translate3d(${start}px, 0, 0)`;
            layer.append(bird);

            if (reducedMotion.matches) {
                bird.style.transform = `translate3d(${width / 2 - size / 2}px, 0, 0)`;
            } else if (window.gsap && typeof window.gsap.to === 'function') {
                animations.push(window.gsap.to(bird, {
                    x: end,
                    y: -rise,
                    duration,
                    delay: index * spacing,
                    ease: 'none'
                }));
            } else if (typeof bird.animate === 'function') {
                animations.push(bird.animate([
                    { transform: `translate3d(${start}px, 0, 0)` },
                    { transform: `translate3d(${end}px, ${-rise}px, 0)` }
                ], {
                    duration: duration * 1000,
                    delay: index * spacing * 1000,
                    fill: 'both',
                    easing: 'linear'
                }));
            }
        }
        timer = setTimeout(stop, (duration + (count - 1) * spacing) * 1000 + 100);
    }

    button.addEventListener('click', play);
    window.addEventListener('pagehide', stop);
    document.addEventListener('mep:animation-suspend', stop);
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            stop();
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stop();
        }
    });
})();
