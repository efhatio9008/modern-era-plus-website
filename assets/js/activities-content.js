// Company Activities editor: only the white activity section is affected.
// This deferred script runs after site-content.js and before app.js.
(() => {
    'use strict';
    const gallery = document.querySelector('.activities-section [data-cms-group="activities.gallery"]');
    if (!gallery) return;
    const edits = window.MEP_EDITS || {};
    const owns = key => Object.hasOwn(edits,key);
    const section = gallery.closest('.activities-section');
    const description = section.querySelector('[data-cms-text="activities.description"]');
    const title = section.querySelector('[data-cms-text="activities.title"]');
    if (owns('activities.description')) description.style.whiteSpace = 'pre-line';
    const caption = description.textContent.trim() || title.textContent.trim() || 'Company activities';
    if (owns('activities.gallery') && Array.isArray(edits['activities.gallery'])) {
        const photos = edits['activities.gallery'].slice(0,20);
        const fragment = document.createDocumentFragment();
        photos.forEach((item,index) => {
            const button = document.createElement('button');
            button.className = 'gallery-tile';
            button.type = 'button';
            button.dataset.galleryContext = 'company-activities';
            button.dataset.zoomSrc = item.url;
            button.dataset.zoomCaption = caption;
            button.setAttribute('aria-label','Open photograph ' + (index+1));
            const image = document.createElement('img');
            image.src = item.url;
            image.alt = caption + ', photo ' + (index+1);
            if (item.width > 0) image.width = item.width;
            if (item.height > 0) image.height = item.height;
            image.loading = 'lazy';
            image.decoding = 'async';
            button.append(image);
            fragment.append(button);
        });
        gallery.replaceChildren(fragment);
        if (!photos.length) {
            gallery.hidden = true;
            gallery.style.display = 'none';
        }
    } else if (owns('activities.title') || owns('activities.description')) {
        // Text-only edits keep all original photos and update their captions.
        gallery.querySelectorAll('[data-zoom-src]').forEach((button,index) => {
            button.dataset.zoomCaption = caption;
            const image = button.querySelector('img');
            if (image) image.alt = caption + ', photo ' + (index+1);
        });
    }
    if (owns('activities.title') || owns('activities.description'))
        gallery.setAttribute('aria-label',caption + ' photographs');
})();
