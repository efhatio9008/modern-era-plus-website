/* V2.5 | All Services quick preview. No shared application changes. */
(() => {
    'use strict';

    const grid = document.getElementById('service-grid');
    const allFilter = document.querySelector('[data-service-filter="All"]');
    const services = window.MEP_DATA?.services;

    if (!grid || !allFilter || !Array.isArray(services)) {
        return;
    }

    const duration = 2.4;
    const key = 'capabilities.quickComplete';
    const completionPhoto = Object.hasOwn(window.MEP_EDITS || {}, key)
        ? window.MEP_EDITS[key][0] : { url: new URL('quick-preview-complete.jpg', document.currentScript.src).href };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let active = null;

    // Gallery markup is independent of the existing service lightbox.
    const dialog = document.createElement('dialog');
    dialog.className = 'mep-quick-dialog';
    dialog.setAttribute('aria-labelledby', 'mep-quick-title');
    dialog.innerHTML = `
        <div class="mep-quick-header">
            <h2 class="mep-quick-title" id="mep-quick-title"></h2>
            <button class="mep-quick-close" type="button" aria-label="Close preview">×</button>
        </div>
        <div class="mep-quick-stage"><img alt=""></div>
        <p class="mep-quick-status" role="status"></p>
    `;
    document.body.append(dialog);

    const title = dialog.querySelector('.mep-quick-title');
    const closeButton = dialog.querySelector('.mep-quick-close');
    const image = dialog.querySelector('img');
    const status = dialog.querySelector('.mep-quick-status');

    // Keep the original card link intact; the button is its sibling.
    function syncCards() {
        const enabled = allFilter.getAttribute('aria-pressed') === 'true';

        grid.querySelectorAll('.service-card').forEach(card => {
            const existing = card.querySelector('.mep-quick-button');

            if (!enabled) {
                existing?.remove();
                card.classList.remove('mep-quick-card');
                return;
            }

            if (existing) {
                return;
            }

            const link = card.querySelector('a');
            const foot = card.querySelector('.card-foot');
            if (!link || !foot) {
                return;
            }

            const slug = new URL(link.href).searchParams.get('service');
            const service = services.find(item => item.slug === slug);
            if (!service?.images?.length) {
                return;
            }

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'mep-quick-button';
            button.textContent = 'QUICK';
            button.setAttribute('aria-label', `Quick preview: ${service.name}`);
            button.setAttribute('aria-haspopup', 'dialog');
            button.setAttribute('aria-expanded', 'false');
            button.style.fontSize = getComputedStyle(foot).fontSize;
            button.style.fontFamily = getComputedStyle(foot).fontFamily;
            button.addEventListener('click', () => openPreview(service, button));
            card.classList.add('mep-quick-card');
            card.append(button);
        });
    }

    // Load each photo before starting its rotation; failed images are skipped.
    function loadPhoto(photo) {
        return new Promise(resolve => {
            const loader = new Image();
            const timer = setTimeout(() => finish(false), 10000);

            function finish(ok) {
                clearTimeout(timer);
                loader.onload = null;
                loader.onerror = null;
                resolve(ok);
            }

            loader.onload = () => finish(true);
            loader.onerror = () => finish(false);
            loader.src = photo.url;
        });
    }

    function animatePhoto(session) {
        return new Promise(resolve => {
            const seconds = reducedMotion.matches ? 1.5 : duration;
            let finished = false;

            const finish = () => {
                if (finished) {
                    return;
                }

                finished = true;
                // Hide the outgoing photo before releasing animation styles.
                image.style.visibility = 'hidden';
                clearTimeout(session.timer);
                session.timer = null;
                session.animation?.kill?.();
                session.animation?.cancel?.();
                session.animation = null;
                session.finish = null;
                image.style.removeProperty('transform');
                image.style.removeProperty('opacity');
                resolve();
            };

            session.finish = finish;
            session.timer = setTimeout(finish, seconds * 1000 + 100);

            if (reducedMotion.matches) {
                image.style.visibility = 'visible';
                return;
            }

            if (typeof window.gsap?.timeline === 'function') {
                session.animation = window.gsap.timeline({ paused: true, onComplete: finish });
                session.animation
                    .fromTo(image, { rotationY: -85, scale: .86, opacity: 0 }, {
                        rotationY: 0, scale: 1, opacity: 1,
                        duration: .7, ease: 'power2.out'
                    })
                    .to(image, { rotationY: 0, duration: 1 })
                    .to(image, {
                        rotationY: 85, scale: .86, opacity: 0,
                        duration: .7, ease: 'power2.in'
                    });
                session.animation.play(0);
                image.style.visibility = 'visible';
            } else if (typeof image.animate === 'function') {
                session.animation = image.animate([
                    { transform: 'rotateY(-85deg) scale(.86)', opacity: 0 },
                    { transform: 'rotateY(0deg)', opacity: 1, offset: .29 },
                    { transform: 'rotateY(0deg)', opacity: 1, offset: .71 },
                    { transform: 'rotateY(85deg) scale(.86)', opacity: 0 }
                ], { duration: seconds * 1000, fill: 'both', easing: 'ease-in-out' });
                session.animation.onfinish = finish;
                image.style.visibility = 'visible';
            } else {
                image.style.visibility = 'visible';
            }
        });
    }

    async function openPreview(service, button) {
        if (active || typeof dialog.showModal !== 'function') {
            return;
        }

        const session = { button, animation: null, timer: null, finish: null };
        active = session;
        title.textContent = service.name;
        status.textContent = 'Loading photos…';
        image.style.visibility = 'hidden';
        image.removeAttribute('src');
        button.setAttribute('aria-expanded', 'true');
        dialog.showModal();
        closeButton.focus();

        // Preload the shared completion image while the gallery plays.
        const completionReady = completionPhoto ? loadPhoto(completionPhoto) : Promise.resolve(false);

        let shown = 0;
        for (const [index, photo] of service.images.entries()) {
            if (active !== session) {
                return;
            }

            const loaded = await loadPhoto(photo);
            if (active !== session) {
                return;
            }
            if (!loaded) {
                continue;
            }

            // Keep the stage hidden until the next photo is decoded and ready.
            image.src = photo.url;
            if (typeof image.decode === 'function') {
                try {
                    await image.decode();
                } catch {
                    continue;
                }
            }
            if (active !== session) {
                return;
            }
            image.alt = `${service.name} — image ${index + 1}`;
            status.textContent = `${index + 1} / ${service.images.length} IMAGES`;
            shown += 1;
            await animatePhoto(session);
        }

        const completionLoaded = await completionReady;
        if (active === session) {
            // Keep the completion image static and clear the outgoing animation state.
            if (completionLoaded) {
                window.gsap?.set?.(image, { clearProps: 'transform,opacity' });
                image.style.removeProperty('transform');
                image.style.removeProperty('opacity');
                image.src = completionPhoto.url;
                image.alt = 'Preview complete — thumbs up';
                image.style.visibility = 'visible';
            }

            status.textContent = shown === service.images.length
                ? `Preview complete · ${shown} IMAGES`
                : `Preview complete · ${shown} of ${service.images.length} images available`;
        }
    }

    function closePreview() {
        const session = active;
        active = null;
        if (session) {
            session.finish?.();
            session.button.setAttribute('aria-expanded', 'false');
            session.button.focus();
        }
        image.style.visibility = 'hidden';
        image.removeAttribute('src');
    }

    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', closePreview);
    dialog.addEventListener('click', event => {
        if (event.target === dialog) {
            const rect = dialog.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom) {
                dialog.close();
            }
        }
    });

    const observer = new MutationObserver(syncCards);
    observer.observe(grid, { childList: true });
    observer.observe(allFilter, { attributes: true, attributeFilter: ['aria-pressed'] });
    syncCards();
})();
