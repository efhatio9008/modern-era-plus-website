/* Modern Era Plus | Company and HSE card animations. No external assets. */
(() => {
    'use strict';
    const page = document.body.dataset.page;
    const ids = page === 'about' ? ['quality', 'safety', 'delivery'] : page === 'hse' ? ['health', 'environment', 'assurance', 'improvement'] : [];
    if (!ids.length || document.getElementById('mep-card-effect'))
        return;
    const cards = [...document.querySelectorAll(page === 'about' ? 'main .icon-grid > .icon-feature' : 'main .policy-grid > .policy-block')];
    const palette = { navy: '#15394c', teal: '#087c7e', light: '#dcefee', gold: '#e8ad45', blue: '#77bacd', green: '#529d72', white: '#fff', line: '#b7d5d9' };
    const { navy: N, teal: T, light: L, gold: G, blue: B, green: E, white: W, line: C } = palette;
    const check = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="20" fill="${T}"/><path d="m-9 0 6 6 12-13" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    const spark = (x, y) => `<path class="mep-fx-spark" style="--delay:${(x % 7) / 10}s" d="M${x} ${y - 8}v16m-8-8h16" stroke="${G}" stroke-width="2.5" stroke-linecap="round"/>`;
    const gear = `<path d="m0-43 10 3 5 9 10 4 10-2 7 8-3 10 3 10 8 7-3 11-10 3-6 8 1 10-10 5-8-6-10 1-7 8-11-3-3-10-8-6-10 1-5-10 6-8-1-10-8-7 3-11 10-3 6-8-1-10 10-5 8 6 10-1z" fill="${B}" stroke="${N}" stroke-width="2.5" stroke-linejoin="round"/><circle r="23" fill="${L}" stroke="${N}" stroke-width="3"/><circle r="10" fill="${W}" stroke="${N}" stroke-width="2"/>`;
    const helmet = `<path d="M-49 0a49 49 0 0 1 98 0v9h-98z" fill="${G}" stroke="${N}" stroke-width="3"/><path d="M-15-43v28m30-28v28" stroke="#c88a22" stroke-width="4" stroke-linecap="round"/><rect x="-57" y="5" width="114" height="13" rx="6" fill="#f7d37e" stroke="${N}" stroke-width="3"/>`;
    const clipboard = `<rect x="-46" y="-61" width="92" height="122" rx="10" fill="${W}" stroke="${N}" stroke-width="3"/><rect x="-20" y="-68" width="40" height="16" rx="6" fill="${T}"/><g stroke="${C}" stroke-width="5" stroke-linecap="round"><path d="M-9-29h31M-9 0h31M-9 29h31"/></g><g fill="none" stroke="${T}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path class="mep-fx-draw" style="--delay:.2s" pathLength="1" d="m-29-30 5 5 8-10"/><path class="mep-fx-draw" style="--delay:.55s" pathLength="1" d="m-29-1 5 5 8-10"/><path class="mep-fx-draw" style="--delay:.9s" pathLength="1" d="m-29 28 5 5 8-10"/></g>`;
    const scenes = {
        quality: `<g transform="translate(113 100)"><g class="mep-fx-gear">${gear}</g></g><g transform="translate(220 101)"><g class="mep-fx-pop"><path d="M-27 19-41 64-15 53 0 70 15 53 41 64 27 19" fill="${T}" stroke="${N}" stroke-width="2"/><circle r="49" fill="#f5cf7a" stroke="${N}" stroke-width="3"/><circle r="37" fill="${W}" stroke="${G}" stroke-width="3"/><path d="m-16 0 11 11 23-25" fill="none" stroke="${T}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g></g>${spark(179, 39)}${spark(279, 49)}${spark(285, 132)}`,
        safety: `<g transform="translate(117 111)"><g class="mep-fx-rise"><path d="M-49 74v-20q0-35 49-35t49 35v20z" fill="${B}" stroke="${N}" stroke-width="3"/><path d="M-28 33v41m56-41v41" stroke="#f5cf7a" stroke-width="11"/><rect x="-32" y="-28" width="64" height="58" rx="27" fill="#f1d2af" stroke="${N}" stroke-width="3"/><path d="M-12 9q12 9 24 0" stroke="${N}" fill="none" stroke-width="2.5" stroke-linecap="round"/><circle cx="-12" cy="-6" r="2.5" fill="${N}"/><circle cx="12" cy="-6" r="2.5" fill="${N}"/><g transform="translate(0 -30) scale(.83)">${helmet}</g></g></g><g transform="translate(230 108)"><g class="mep-fx-pop"><path d="M0-53 48-36v34Q44 32 0 55-44 32-48-2v-34z" fill="${T}" stroke="${N}" stroke-width="3"/><path d="m-20 0 13 13 27-29" stroke="${W}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>${spark(287, 61)}${spark(188, 39)}`,
        delivery: `<path d="M20 165h320" stroke="${N}" stroke-width="3" stroke-linecap="round"/><path class="mep-fx-road" d="M27 180h30m17 0h30m17 0h30m17 0h30m17 0h30m17 0h30m17 0h30" stroke="${C}" stroke-width="3" stroke-linecap="round"/><g transform="translate(36 67)"><g class="mep-fx-truck"><path d="M0 82h179V14H0z" fill="${T}" stroke="${N}" stroke-width="3"/><rect x="10" y="24" width="159" height="48" rx="4" fill="#c9e5e6"/><path d="M179 35h50l33 36v11h-83z" fill="${G}" stroke="${N}" stroke-width="3"/><path d="M192 43h30l22 25h-52z" fill="${W}" stroke="${N}" stroke-width="2"/><path d="M21 48h58m-43-12 43 12-43 12" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 82h262v9H0z" fill="${N}"/><g transform="translate(41 91)"><g class="mep-fx-wheel"><circle r="17" fill="${N}"/><circle r="8" fill="${B}"/><path d="M-6 0H6M0-6V6" stroke="${W}" stroke-width="2"/></g></g><g transform="translate(215 91)"><g class="mep-fx-wheel"><circle r="17" fill="${N}"/><circle r="8" fill="${B}"/><path d="M-6 0H6M0-6V6" stroke="${W}" stroke-width="2"/></g></g></g></g><g transform="translate(297 46)"><g class="mep-fx-pop">${check(0, 0, 1.25)}</g></g>`,
        health: `<g transform="translate(111 83)"><g class="mep-fx-rise">${helmet}</g></g><g transform="translate(109 140)"><g class="mep-fx-pop"><rect x="-49" y="-30" width="98" height="60" rx="10" fill="${W}" stroke="${N}" stroke-width="3"/><path d="M-17-30v-10h34v10" fill="none" stroke="${N}" stroke-width="3"/><path d="M-8-19H8V-7H20V7H8V19H-8V7H-20V-7H-8z" fill="${T}"/></g></g><g transform="translate(245 108)"><g class="mep-fx-pop"><path d="M0 49Q-56 10-56-15c0-34 36-43 56-18 20-25 56-16 56 18Q56 10 0 49z" fill="#d9eeee" stroke="${T}" stroke-width="3"/><path class="mep-fx-draw" pathLength="1" d="M-47 0h21l9-17 13 35 12-24 9 6h30" fill="none" stroke="${T}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></g></g>${spark(306, 40)}`,
        environment: `<g transform="translate(116 165)"><ellipse cy="0" rx="74" ry="13" fill="#cee5d8"/><g class="mep-fx-grow"><path d="M0 0v-82" stroke="#8a6d44" stroke-width="11" stroke-linecap="round"/><path d="M0-45-28-68M0-61 27-86" stroke="#8a6d44" stroke-width="6" stroke-linecap="round"/><circle cx="-27" cy="-74" r="30" fill="${E}"/><circle cx="25" cy="-88" r="33" fill="#7eb99a"/><circle cy="-107" r="32" fill="${E}"/><path d="M-37-79q15-10 28 0m24-13q14-13 27 0" fill="none" stroke="#b2d8bd" stroke-width="3" stroke-linecap="round"/></g></g><g transform="translate(243 106)"><g class="mep-fx-pop"><path d="M0-57Q-47 0-47 23a47 47 0 0 0 94 0Q47 0 0-57z" fill="${B}" stroke="${N}" stroke-width="3"/><path d="M-25 17q0 22 21 25" stroke="${W}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="m-11 7 9 9 21-25" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></g>${spark(299, 61)}${spark(193, 39)}`,
        assurance: `<g transform="translate(132 105)"><g class="mep-fx-rise">${clipboard}</g></g><g transform="translate(234 111)"><g class="mep-fx-scan"><path d="m25 25 32 32" stroke="${N}" stroke-width="15" stroke-linecap="round"/><circle r="38" fill="#dcefee" fill-opacity=".88" stroke="${T}" stroke-width="7"/><path d="m-17 0 11 11 23-24" stroke="${T}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>${spark(289, 43)}${spark(69, 45)}`,
        improvement: `<g transform="translate(180 105)"><g class="mep-fx-cycle" stroke="${B}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-87-27a91 91 0 0 1 158-33l10 11m-23 1 23-1 1-23M87 27a91 91 0 0 1-158 33l-10-11m23-1-23 1-1 23"/></g></g><path d="M112 154h137" stroke="${N}" stroke-width="3" stroke-linecap="round"/><g fill="${T}"><rect class="mep-fx-bar" style="--delay:.1s" x="123" y="119" width="25" height="35" rx="3"/><rect class="mep-fx-bar" style="--delay:.3s" x="164" y="93" width="25" height="61" rx="3"/><rect class="mep-fx-bar" style="--delay:.5s" x="205" y="64" width="25" height="90" rx="3"/></g><path class="mep-fx-draw" style="--delay:.7s" pathLength="1" d="m116 99 46-25 33 4 42-36m-22 0h22v21" stroke="${G}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${spark(286, 73)}${spark(80, 128)}`
    };
    const captions = { quality: 'Workmanship • Engineering • Project outcomes', safety: 'Safe work • Health • Responsibility', delivery: 'Coordination • Solutions • Timely delivery', health: 'Prevention • Personnel welfare • Safe work', environment: 'Clean sites • Responsible practices • Reduced impacts', assurance: 'Checks • Coordination • Consistent workmanship', improvement: 'Review • Improve • Repeat' };
    const dialog = document.createElement('dialog');
    dialog.id = 'mep-card-effect';
    dialog.setAttribute('aria-labelledby', 'mep-fx-title');
    dialog.setAttribute('aria-describedby', 'mep-fx-description');
    dialog.innerHTML = `<div class="mep-fx-head"><div><span class="mep-fx-brand">MODERN ERA PLUS</span><h2 id="mep-fx-title"></h2></div><button type="button" class="mep-fx-close" aria-label="Close animation" autofocus>&times;</button></div><div class="mep-fx-content"><div class="mep-fx-stage" aria-hidden="true"></div><div class="mep-fx-caption"></div><p id="mep-fx-description"></p><button type="button" class="mep-fx-replay"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 1 2.6 6.4M3 4v8h8" stroke-linecap="round" stroke-linejoin="round"/></svg>Replay animation</button></div>`;
    document.body.append(dialog);
    const stage = dialog.querySelector('.mep-fx-stage');
    let active, trigger;
    function render() { dialog.querySelector('.mep-fx-editor-photo')?.remove(); stage.innerHTML = `<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="1" y="1" width="358" height="208" rx="16" fill="#edf6f6"/><circle cx="180" cy="106" r="91" fill="#e0eeee"/><path d="M22 191h316" stroke="${C}" stroke-width="1" stroke-dasharray="3 6"/>${scenes[active]}</svg>`;
        const photo = window.MEP_EDITS?.['about.quick.' + active]?.[0];
        if (page === 'about' && photo) {
            const img = document.createElement('img');
            img.src = photo.url;
            img.alt = active + ' reference photograph';
            img.style.cssText = 'display:block;width:100%;max-height:18rem;object-fit:contain';
            stage.after(img);
            img.className = 'mep-fx-editor-photo';
        }
    }
    function open(card, id, button) {
        if (dialog.open)
            return;
        active = id;
        trigger = button;
        dialog.querySelector('#mep-fx-title').textContent = card.querySelector('h3').textContent.trim().replace(/^\d+\s*·\s*/, '');
        dialog.querySelector('#mep-fx-description').textContent = card.querySelector('p').textContent.trim();
        dialog.querySelector('.mep-fx-caption').textContent = captions[id];
        render();
        dialog.showModal();
        document.documentElement.classList.add('mep-fx-open');
        dialog.querySelector('.mep-fx-close').focus({ preventScroll: true });
    }
    dialog.querySelector('.mep-fx-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('.mep-fx-replay').addEventListener('click', render);
    dialog.addEventListener('click', e => { if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            dialog.close();
    } });
    dialog.addEventListener('close', () => { document.documentElement.classList.remove('mep-fx-open'); stage.replaceChildren(); dialog.querySelector('.mep-fx-editor-photo')?.remove(); trigger?.focus({ preventScroll: true }); });
    cards.forEach((card, i) => {
        const id = ids[i];
        if (!id || !card.querySelector('h3') || !card.querySelector('p'))
            return;
        card.classList.add('mep-fx-card');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mep-fx-trigger';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', dialog.id);
        button.setAttribute('aria-label', 'View animation: ' + card.querySelector('h3').textContent.trim());
        button.innerHTML = '<span class="mep-fx-indicator" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none"/></svg></span>';
        button.addEventListener('click', () => open(card, id, button));
        card.append(button);
    });
})();
/* Home strip: 1.8 seconds for most scenes, 3.5 seconds for Pipeworks. */
(() => {
    if (document.body.dataset.page !== 'home')
        return;
    const cards = [...document.querySelectorAll('main .strip > .strip-inner > .strip-item')];
    if (cards.length !== 4 || document.getElementById('mep-card-effect'))
        return;
    const N = '#15394c', T = '#087c7e', B = '#77bacd', G = '#e8ad45';
    const fade = (s, d, body) => `<g opacity="0">${body}<animate attributeName="opacity" from="0" to="1" begin="${s}s" dur="${d}s" fill="freeze"/></g>`;
    const draw = (s, d, path, color = T, w = 3) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${w}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="stroke-dashoffset" from="100" to="0" begin="${s}s" dur="${d}s" fill="freeze"/></path>`;
    const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${f}" stroke="${N}" stroke-width="2"/>`;
    const text = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="10" font-family="Arial,sans-serif" fill="${N}">${t}</text>`;
    const finish = (label) => fade(12, 3, `<circle cx="310" cy="35" r="17" fill="${T}"/><path d="m302 35 6 6 10-12" fill="none" stroke="white" stroke-width="3"/>${text(180, 199, label)}`);
    const scenes = {
        facilities: () => draw(0, 3, 'M42 169V47H318V169H42 M180 47V169 M42 110H318', N, 4) + fade(3, 3, rect(58, 61, 95, 35, '#dcefee') + rect(64, 66, 27, 24, 'white') + rect(195, 60, 103, 36, B) + rect(205, 66, 25, 23, 'white')) + fade(6, 3, rect(58, 125, 95, 29, B) + rect(195, 124, 45, 30, 'white') + rect(252, 124, 45, 30, '#dcefee')) + fade(9, 3, `<path d="M75 52H285" stroke="${G}" stroke-width="5" stroke-dasharray="12 8"/>${text(108, 105, 'LIVING QUARTERS')}${text(246, 105, 'FIT-OUT')}${text(180, 182, 'SERVICES CONNECTED')}`) + finish('FACILITY READY'),
        engineering: () => fade(0, 2, `<g stroke="#b7d5d9" stroke-width="1">${Array.from({ length: 13 }, (_, i) => `<path d="M${30 + i * 25} 25V175"/>`).join('')}${Array.from({ length: 7 }, (_, i) => `<path d="M30 ${25 + i * 25}H330"/>`).join('')}</g>`) + draw(1, 4, 'M65 155V55H295V155H65 M65 55L295 155 M295 55L65 155', T, 2) + fade(5, 3, `<path d="M65 155V55H295V155M65 105H295" fill="none" stroke="${N}" stroke-width="10"/>`) + fade(8, 4, `<g fill="${G}" stroke="${N}">${[[65, 55], [295, 55], [65, 105], [295, 105], [65, 155], [295, 155]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g><path d="M65 170H295M65 165V175M295 165V175" stroke="${T}"/>${text(180, 184, 'FABRICATION CHECK')}`) + finish('STRUCTURE VERIFIED'),
        pipeworks: () => fade(0, 3, `<path d="M35 135H120V65H240V135H325" fill="none" stroke="${N}" stroke-width="28" stroke-linejoin="round"/><path d="M35 135H120V65H240V135H325" fill="none" stroke="#b7d5d9" stroke-width="19" stroke-linejoin="round"/>`) + fade(3, 3, `<g fill="${G}" stroke="${N}"><rect x="100" y="118" width="40" height="10"/><rect x="220" y="118" width="40" height="10"/><rect x="172" y="48" width="12" height="34"/></g>${text(180, 30, 'JOINT REHABILITATION')}`) + draw(6, 3, 'M35 135H120V65H240V135H325', T, 9) + `<circle r="5" fill="white" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="9s" dur=".1s" fill="freeze"/><animateMotion path="M35 135H120V65H240V135H325" begin="9s" dur="6s" fill="freeze"/></circle>` + finish('FLOW RESTORED'),
        technical: () => fade(0, 3, rect(35, 65, 120, 90, B) + rect(48, 80, 94, 45, '#dcefee') + rect(205, 38, 115, 120, N) + rect(215, 50, 95, 65, '#dcefee')) + fade(3, 3, `<path d="M95 125V170H260V158" fill="none" stroke="${N}" stroke-width="4"/><rect x="75" y="85" width="40" height="20" rx="5" fill="${G}"/>${text(95, 58, 'INSPECTION')}`) + `<path d="M50 80V125" stroke="${T}" stroke-width="4" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="6s" dur=".1s" fill="freeze"/><animateTransform attributeName="transform" type="translate" from="0 0" to="90 0" begin="6s" dur="4s" fill="freeze"/></path>` + draw(7, 5, 'M220 87H232L242 66 253 101 265 76 275 87H305', T, 3) + fade(10, 2, text(263, 139, 'READING STABLE')) + finish('MAINTENANCE CHECK COMPLETE')
    };
    const captions = { facilities: 'Living quarters • Fit-out • Facility readiness', engineering: 'Design • Fabrication • Verification', pipeworks: 'Rehabilitation • Connections • Flow', technical: 'Inspection • Diagnostics • Maintenance' };
    const dialog = document.createElement('dialog');
    dialog.id = 'mep-card-effect';
    dialog.className = 'mep-home-fx';
    dialog.setAttribute('aria-labelledby', 'mep-fx-title');
    dialog.setAttribute('aria-describedby', 'mep-fx-description');
    dialog.innerHTML = '<div class="mep-fx-head"><div><span class="mep-fx-brand">MODERN ERA PLUS</span><h2 id="mep-fx-title"></h2></div><button type="button" class="mep-fx-close" aria-label="Close animation" autofocus>&times;</button></div><div class="mep-fx-content"><div class="mep-fx-stage" aria-hidden="true"></div><div class="mep-fx-caption"></div><p id="mep-fx-description"></p><button type="button" class="mep-fx-replay">Replay animation</button></div>';
    document.body.append(dialog);
    const stage = dialog.querySelector('.mep-fx-stage');
    let active, trigger;
    const homeDurations = { facilities: 1.8, engineering: 1.8, pipeworks: 3.5, technical: 1.8 };
    const originalDuration = 15;
    // Scale every SMIL timing attribute, including explicit motion/transform
    // animations, so each original scene completes at its assigned duration.
    function render() {
        const homeDuration = homeDurations[active];
        const scene = scenes[active]().replace(/\b(begin|dur)="((?:\d+(?:\.\d+)?|\.\d+))s"/g,
            (_, attribute, seconds) => `${attribute}="${Number((Number(seconds) * homeDuration / originalDuration).toFixed(4))}s"`);
        stage.innerHTML = `<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="1" y="1" width="358" height="208" rx="16" fill="#edf6f6"/>${scene}</svg>`;
        const svg = stage.firstElementChild;
        svg.setCurrentTime(0);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            svg.setCurrentTime(homeDuration);
            svg.pauseAnimations();
        }
    }
    cards.forEach(card => { const title = card.querySelector('strong'), desc = card.querySelector('small'); if (!title || !desc)
        return; const id = title.textContent.trim().toLowerCase(); if (!scenes[id])
        return; card.classList.add('mep-fx-card'); const b = document.createElement('button'); b.type = 'button'; b.className = 'mep-fx-trigger'; b.setAttribute('aria-label', 'View animation: ' + title.textContent.trim()); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', dialog.id); b.innerHTML = '<span class="mep-fx-indicator" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none"/></svg></span>'; card.append(b); b.addEventListener('click', () => { if (dialog.open)
        return; active = id; trigger = b; dialog.querySelector('h2').textContent = title.textContent.trim(); dialog.querySelector('p').textContent = desc.textContent.trim(); dialog.querySelector('.mep-fx-caption').textContent = captions[id]; dialog.showModal(); document.documentElement.classList.add('mep-fx-open'); render(); }); });
    dialog.querySelector('.mep-fx-close').onclick = () => dialog.close();
    dialog.querySelector('.mep-fx-replay').onclick = render;
    dialog.addEventListener('click', e => { if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            dialog.close();
    } });
    dialog.addEventListener('close', () => { stage.replaceChildren(); document.documentElement.classList.remove('mep-fx-open'); trigger?.focus({ preventScroll: true }); });
})();
