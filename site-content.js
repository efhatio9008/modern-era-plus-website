(() => {
    'use strict';
    const embedded = document.getElementById('mep-published-content');
    let edits = embedded ? JSON.parse(embedded.textContent) : (window.MEP_PUBLISHED_CONTENT?.values || {});
    let editorPreview = false;
    if (window.parent !== window && new URLSearchParams(location.search).has('editor-preview')) {
        try {
            editorPreview = window.parent.location.pathname.endsWith('/admin.html');
            if (editorPreview)
                edits = JSON.parse(sessionStorage.getItem('mep-editor-preview') || '{}');
        } catch { /* Cross-origin embedding does not receive draft content. */ }
    }
    if (editorPreview) {
        document.addEventListener('click', event => {
            const target = event.target.closest('[data-cms-text]');
            const key = target?.dataset.cmsText.split(' ').find(value => value !== '-');
            if (!key) return;
            event.preventDefault();
            window.parent.postMessage({ type: 'mep-edit-field', key }, location.origin);
        });
    }
    window.MEP_EDITS = edits;
    const own = key => Object.hasOwn(edits, key);
    const data = window.MEP_DATA;
    if (!data) return;

    for (const service of data.services) {
        const prefix = 'cap:' + service.slug + '.';
        for (const property of ['name', 'summary', 'detail', 'images']) {
            if (own(prefix + property)) service[property] = edits[prefix + property];
        }
        data.assets[service.slug] = service.images;
    }
    if (own('technology.pipeline')) data.assets['photo-pipe-in-liner'] = edits['technology.pipeline'];
    if (own('about.gallery')) data.assets['home-photo'] = edits['about.gallery'];

    for (const el of document.querySelectorAll('[data-cms-text]')) {
        const keys = el.dataset.cmsText.split(' ');
        const nodes = [...el.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        keys.forEach((key, index) => {
            const node = nodes[index];
            if (node && own(key)) node.nodeValue = node.nodeValue.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, pre, post) => pre + edits[key] + post);
        });
    }

    const setImage = (img, item) => {
        if (item) {
            img.src = item.url;
            img.hidden = false;
        } else {
            img.removeAttribute('src');
            img.hidden = true;
        }
        const stage = img.closest('[data-image-fx]');
        if (stage) stage.hidden = !item;
        const figure = img.closest('.image-figure');
        if (figure) figure.hidden = !item;
    };

    for (const img of document.querySelectorAll('[data-cms-image]')) {
        if (own(img.dataset.cmsImage)) setImage(img, edits[img.dataset.cmsImage][0]);
    }
    for (const el of document.querySelectorAll('[data-cms-cover], [data-cms-related]')) {
        const cover = el.dataset.cmsCover;
        const [slug, property] = (cover || el.dataset.cmsRelated).split(':');
        const prefix = 'cap:' + slug + '.';
        const key = prefix + (cover ? 'images' : property);
        if (own(key)) {
            if (cover) setImage(el, edits[key][Number(property)] || edits[key][0]);
            else el.textContent = edits[key];
        }
    }
    const slideshow = document.querySelector('[data-cms-group="index.slideshow"]');
    if (slideshow && own('index.slideshow')) {
        const photos = edits['index.slideshow'];
        slideshow.dataset.slideCount = photos.length;
        slideshow.querySelectorAll('img').forEach((img, index) => setImage(img, photos[index]));
        slideshow.querySelector('#company-slide-toggle').hidden = photos.length < 2;
        slideshow.hidden = photos.length === 0;
        if (photos.length === 0) slideshow.parentElement.classList.add('mep-slide-free');
    }
    if (own('technology.pipeline')) {
        const first = edits['technology.pipeline'][0];
        document.querySelectorAll('[data-cms-pipeline]').forEach(img => setImage(img, first));
        const video = document.querySelector('video[data-cms-movie]');
        if (video && first) video.poster = first.url;
        else video?.removeAttribute('poster');
    }
    for (const video of document.querySelectorAll('[data-cms-movie]')) {
        const key = video.dataset.cmsMovie;
        if (!own(key)) continue;
        const item = edits[key][0];
        if (item) {
            video.querySelector('source').src = item.url;
            video.load();
        } else {
            video.closest('.video-card').hidden = true;
        }
    }
    for (const link of document.querySelectorAll('[data-cms-document]')) {
        if (!own(link.dataset.cmsDocument)) continue;
        const item = edits[link.dataset.cmsDocument][0];
        if (item) link.href = item.url;
        else link.hidden = true;
    }
    if (own('contact.text.12')) {
        data.contact.email = edits['contact.text.12'];
        for (const link of document.querySelectorAll('main a[href^="mailto:"]')) {
            const query = link.getAttribute('href').split('?')[1];
            link.href = 'mailto:' + data.contact.email + (query ? '?' + query : '');
        }
    }
    if (own('contact.text.8')) {
        data.contact.tel = edits['contact.text.8'];
        const link = document.querySelector('main a[href^="tel:"]');
        if (link) link.href = 'tel:' + data.contact.tel.replace(/[^+\d]/g, '');
    }
    if (own('contact.text.10')) data.contact.fax = edits['contact.text.10'];
    const addressKeys = ['contact.text.4','contact.text.5','contact.text.6'];
    if (addressKeys.some(own)) {
        const defaults = ['Lot 1980–1981, Block 5,','Kuala Baram District, Senadin,','98000 Miri, Sarawak, Malaysia'];
        data.contact.office = addressKeys.map((key, index) => edits[key] ?? defaults[index]).join(' ');
    }
})();
