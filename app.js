(() => {
    'use strict';
    document.documentElement.classList.add('has-js');
    const $ = sel => document.querySelector(sel);
    const $$ = sel => [...document.querySelectorAll(sel)];
    const data = window.MEP_DATA || { assets: {}, services: [] };
    const mobileBtn = $('#mobile-toggle'), mobilePanel = $('#mobile-panel');
    const mobileLayout = window.matchMedia('(max-width:900px)');
    function setMobile(open) {
        if (!mobileBtn || !mobilePanel)
            return;
        mobilePanel.hidden = !open;
        mobileBtn.setAttribute('aria-expanded', String(open));
        mobileBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        mobileBtn.textContent = open ? '×' : '☰';
    }
    if (mobileBtn && mobilePanel) {
        mobileBtn.addEventListener('click', () => setMobile(mobilePanel.hidden));
        mobilePanel.addEventListener('click', e => {
            if (e.target.closest('a'))
                setMobile(false);
        });
        document.addEventListener('pointerdown', e => {
            if (!mobilePanel.hidden && !mobilePanel.contains(e.target) && !mobileBtn.contains(e.target))
                setMobile(false);
        });
        document.addEventListener('focusin', e => {
            if (!mobilePanel.hidden && !mobilePanel.contains(e.target) && e.target !== mobileBtn)
                setMobile(false);
        });
        mobileLayout.addEventListener('change', () => setMobile(false));
    }
    const drop = $('#services-drop'), dropBtn = $('#services-toggle');
    let dropPinned = false;
    function setDrop(open) {
        drop.classList.toggle('open', open);
        dropBtn.setAttribute('aria-expanded', String(open));
        if (!open)
            dropPinned = false;
    }
    if (drop && dropBtn) {
        dropBtn.addEventListener('click', () => {
            dropPinned = !dropPinned;
            setDrop(dropPinned);
        });
        drop.addEventListener('pointerenter', e => {
            if (e.pointerType === 'mouse')
                setDrop(true);
        });
        drop.addEventListener('pointerleave', e => {
            if (e.pointerType === 'mouse' && !dropPinned && !drop.contains(document.activeElement))
                setDrop(false);
        });
        drop.addEventListener('focusout', e => {
            if (!drop.contains(e.relatedTarget))
                setDrop(false);
        });
        document.addEventListener('pointerdown', e => {
            if (!drop.contains(e.target))
                setDrop(false);
        });
        mobileLayout.addEventListener('change', () => setDrop(false));
    }
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape')
            return;
        if (modal && !modal.hidden) {
            closeLightbox();
            return;
        }
        if (mobilePanel && !mobilePanel.hidden) {
            setMobile(false);
            mobileBtn.focus();
        }
        if (drop?.classList.contains('open')) {
            const returnFocus = drop.contains(document.activeElement);
            setDrop(false);
            if (returnFocus)
                dropBtn.focus();
        }
    });
    const slideToggle = $('#company-slide-toggle');
    slideToggle?.addEventListener('click', () => {
        const paused = slideToggle.closest('.company-slideshow').classList.toggle('is-paused');
        slideToggle.setAttribute('aria-pressed', String(paused));
        slideToggle.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
    });
    $('#to-top')?.addEventListener('click', () => {
        $('.site-header .brand')?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const io = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    io.unobserve(entry.target);
                }
            }
        }, { threshold: .075, rootMargin: '0px 0px 35px 0px' });
        $$('.reveal').forEach(el => io.observe(el));
    }
    else {
        $$('.reveal').forEach(el => el.classList.add('visible'));
    }
    // Every image in the source folders is represented by a viewable image in its service/technology/company gallery.
    function imageButton(item, index, title, context) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gallery-tile';
        btn.dataset.zoomSrc = item.url;
        btn.dataset.zoomCaption = title + ' — image ' + (index + 1);
        btn.dataset.galleryContext = context;
        btn.setAttribute('aria-label', 'Open image ' + (index + 1) + ' of ' + title);
        if (item.width / item.height > 1.8 || item.height / item.width > 1.7)
            btn.classList.add('contain');
        const im = document.createElement('img');
        im.src = item.url;
        im.width = item.width;
        im.height = item.height;
        im.alt = title + ' — source photograph ' + (index + 1);
        im.loading = 'lazy';
        im.decoding = 'async';
        btn.append(im);
        return btn;
    }
    $$('[data-gallery-group]').forEach(el => {
        const key = el.dataset.galleryGroup, arr = data.assets[key] || [], title = el.getAttribute('aria-label') || key;
        const limit = Number(el.dataset.limit) || arr.length;
        arr.slice(0, limit).forEach((item, index) => el.append(imageButton(item, index, title, key + '-' + el.dataset.limit)));
    });
    const serviceGrid = $('#service-grid');
    if (serviceGrid) {
        const filterButtons = $$('[data-service-filter]'), search = $('#service-search'), count = $('#service-count'), moreBtn = $('#service-more');
        let current = 'All', expanded = false;
        const render = () => {
            const q = (search?.value || '').trim().toLowerCase();
            const matches = data.services.filter(s => (current === 'All' || s.group === current) && (!q || (s.name + ' ' + s.summary + ' ' + s.group).toLowerCase().includes(q)));
            // Present a compact overview at first; a search always reveals every matching service.
            const visible = (expanded || q) ? matches : matches.slice(0, 6);
            serviceGrid.replaceChildren();
            for (const s of visible) {
                const card = document.createElement('article');
                card.className = 'service-card';
                const a = document.createElement('a');
                a.href = 'service.html?service=' + encodeURIComponent(s.slug);
                a.setAttribute('aria-label', 'View ' + s.name);
                const im = document.createElement('img');
                const cover = s.images[0];
                if (cover) {
                    im.src = cover.url;
                    if (cover.width) im.width = cover.width;
                    if (cover.height) im.height = cover.height;
                }
                im.alt = s.name + ' photo';
                im.loading = 'lazy';
                im.decoding = 'async';
                const body = document.createElement('div');
                body.className = 'body';
                const idx = document.createElement('span');
                idx.className = 'index';
                idx.textContent = s.group.toUpperCase();
                const h = document.createElement('h3');
                h.textContent = s.name;
                const p = document.createElement('p');
                p.textContent = s.summary;
                const foot = document.createElement('div');
                foot.className = 'card-foot';
                const n = document.createElement('span');
                n.textContent = s.images.length + ' IMAGES';
                const arr = document.createElement('span');
                arr.className = 'arr';
                arr.textContent = '↗';
                foot.append(n, arr);
                body.append(idx, h, p, foot);
                if (cover) a.append(im);
                a.append(body);
                card.append(a);
                serviceGrid.append(card);
            }
            if (count)
                count.textContent = (q || expanded || matches.length <= 6 ? matches.length : visible.length) + ' of ' + matches.length + ' matching categories shown';
            if (moreBtn) {
                moreBtn.hidden = !!q || matches.length <= 6;
                moreBtn.textContent = expanded ? 'Show fewer services ↑' : 'View all ' + matches.length + ' services ↓';
                moreBtn.setAttribute('aria-expanded', String(expanded));
            }
            if (!matches.length) {
                const info = document.createElement('p');
                info.textContent = 'No matching categories. Try another keyword or choose All services.';
                serviceGrid.append(info);
            }
        };
        moreBtn?.addEventListener('click', () => { expanded = !expanded; render(); });
        filterButtons.forEach(btn => btn.addEventListener('click', () => { current = btn.dataset.serviceFilter; expanded = false; filterButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn))); render(); }));
        search?.addEventListener('input', render);
        render();
    }
    if (document.body.dataset.page === 'service') {
        const slug = new URLSearchParams(window.location.search).get('service');
        const service = data.services.find(s => s.slug === slug) || data.services[0];
        if (service) {
            $$('header nav a').forEach(link => {
                if (new URL(link.href).searchParams.get('service') === service.slug)
                    link.setAttribute('aria-current', 'page');
            });
            document.title = service.name + ' | Modern Era Plus Sdn. Bhd.';
            const txt = (id, value) => {
                const el = document.getElementById(id);
                if (el)
                    el.textContent = value;
            };
            txt('service-title', service.name);
            txt('service-intro', service.summary);
            txt('service-group', service.group.toUpperCase());
            txt('service-heading', service.name);
            txt('service-summary', service.summary);
            txt('service-description', service.detail);
            txt('service-photo-count', service.images.length + (Object.hasOwn(window.MEP_EDITS || {}, 'cap:' + service.slug + '.images') ? ' PHOTOS' : ' ORIGINAL PHOTOS'));
            const im = $('#service-hero-image');
            if (im) {
                const cover = service.images[0];
                if (cover) {
                    im.src = cover.url;
                    im.alt = service.name + ' project image';
                } else {
                    im.removeAttribute('src');
                    im.hidden = true;
                }
            }
            const gallery = $('#service-gallery');
            if (gallery)
                service.images.forEach((photo, index) => gallery.append(imageButton(photo, index, service.name, service.slug)));
        }
    }
    // Lightbox: mouse, keyboard and touch-swipe controls.
    const modal = $('#lightbox'), modalImg = $('#lightbox-image'), modalMeta = $('#lightbox-meta');
    let photos = [], position = 0, priorFocus = null, touchStart = null;
    function showPhoto(index) {
        if (!photos.length)
            return;
        position = (index + photos.length) % photos.length;
        const el = photos[position];
        modalImg.src = el.dataset.zoomSrc;
        modalImg.alt = el.dataset.zoomCaption || 'Project gallery image';
        modalMeta.textContent = (el.dataset.zoomCaption || 'Project photo') + ' · ' + (position + 1) + ' / ' + photos.length;
    }
    function openLightbox(btn) {
        if (!modal)
            return;
        const context = btn.dataset.galleryContext || 'single';
        photos = $$('[data-zoom-src]').filter(el => (el.dataset.galleryContext || 'single') === context);
        if (!photos.length)
            photos = [btn];
        priorFocus = document.activeElement;
        modal.hidden = false;
        document.body.classList.add('modal-open');
        showPhoto(photos.indexOf(btn));
        modal.querySelector('.close')?.focus();
    }
    function closeLightbox() {
        if (!modal || modal.hidden)
            return;
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        modalImg.removeAttribute('src');
        priorFocus?.focus?.();
    }
    document.addEventListener('click', e => {
        const btn = e.target.closest('[data-zoom-src]');
        if (btn) {
            openLightbox(btn);
            return;
        }
    });
    if (modal) {
        modal.querySelector('.close')?.addEventListener('click', closeLightbox);
        modal.querySelector('.prev')?.addEventListener('click', () => showPhoto(position - 1));
        modal.querySelector('.next')?.addEventListener('click', () => showPhoto(position + 1));
        modal.addEventListener('click', e => {
            if (e.target === modal)
                closeLightbox();
        });
        modal.addEventListener('touchstart', e => { touchStart = e.changedTouches[0]?.clientX ?? null; }, { passive: true });
        modal.addEventListener('touchend', e => {
            if (touchStart == null)
                return;
            const diff = (e.changedTouches[0]?.clientX ?? touchStart) - touchStart;
            if (Math.abs(diff) > 55)
                showPhoto(position + (diff < 0 ? 1 : -1));
            touchStart = null;
        }, { passive: true });
    }
    document.addEventListener('keydown', e => {
        if (!modal || modal.hidden)
            return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            showPhoto(position + (e.key === 'ArrowRight' ? 1 : -1));
        }
        if (e.key === 'Tab') {
            const focusables = [...modal.querySelectorAll('button')];
            const first = focusables[0], last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            }
            else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });
})();

// Public visitor count: anonymous, persistent browser-profile ID (not MAC/IP).
(() => {
    'use strict';
    if (window.self !== window.top || new URLSearchParams(location.search).has('editor-preview') ||
        !['home','about','services','service','projects','hse','technology','contact','activities'].includes(document.body.dataset.page))
        return;
    const output = document.getElementById('mep-visitor-total');
    const idKey = 'mep-visitor-id-v1';
    const sessionKey = 'mep-visitor-counted-v1';
    const idPattern = /^[0-9a-f]{32}$/;
    const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
    const official = ['moderneraplus.com.my','www.moderneraplus.com.my'].includes(location.hostname);
    const render = location.hostname === 'modern-era-plus-website.onrender.com';
    if (!['http:','https:'].includes(location.protocol) || !(local || official || render)) return;
    const endpoint = official
        ? 'https://modern-era-plus-website.onrender.com/api/visitors'
        : '/api/visitors';
    function unavailable() {
        if (output) {
            output.textContent = '—';
            output.title = 'Visitor count temporarily unavailable';
        }
    }
    async function record() {
        let id;
        try {
            id = localStorage.getItem(idKey);
            if (!idPattern.test(id || '')) {
                id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
                localStorage.setItem(idKey,id);
                id = localStorage.getItem(idKey);
                if (!idPattern.test(id || '')) return unavailable();
            }
        } catch { return unavailable(); } // do not create a new count on every blocked-storage visit
        if (!output) {
            try { if (sessionStorage.getItem(sessionKey) === id) return; }
            catch { /* per-page requests remain safe and deduplicated */ }
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 90000);
        try {
            const response = await fetch(endpoint,{
                method:'POST', mode:'cors', credentials:'omit', cache:'no-store',
                headers:{'Content-Type':'application/json'}, body:JSON.stringify({id}),
                signal:controller.signal
            });
            if (!response.ok) throw new Error('Visitor count unavailable');
            const data = await response.json();
            if (!Number.isSafeInteger(data.total) || data.total < 1) throw new Error('Invalid visitor count');
            if (output) {
                output.textContent = data.total.toLocaleString('en-MY');
                output.removeAttribute('title');
            }
            try { sessionStorage.setItem(sessionKey,id); } catch {}
        } catch { unavailable(); }
        finally { clearTimeout(timeout); }
    }
    // Don't count prerendered or background pages until actually visible.
    if (document.visibilityState === 'visible') void record();
    else {
        const onVisible = () => {
            if (document.visibilityState !== 'visible') return;
            document.removeEventListener('visibilitychange',onVisible);
            void record();
        };
        document.addEventListener('visibilitychange',onVisible);
    }
})();
