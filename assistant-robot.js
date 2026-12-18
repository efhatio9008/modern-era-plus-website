/* Modern Era Plus | Standalone, menu-driven website guide. No AI or external dependencies. */
(() => {
    'use strict';
    if (document.getElementById('mep-assistant-robot') || !document.body)
        return;
    const root = document.createElement('aside');
    root.id = 'mep-assistant-robot';
    root.setAttribute('aria-label', 'Website assistant');
    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls)
            node.className = cls;
        if (text)
            node.textContent = text;
        return node;
    };
    const button = (cls, text, action) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    };
    const link = (text, href, external = false) => {
        const a = el('a', 'mep-ar-link', text);
        a.href = href;
        if (external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        }
        return a;
    };
    const icon = (name) => {
        const paths = {
            arrow: '<path d="m6 14 6-6 6 6"/>',
            down: '<path d="m6 9 6 6 6-6"/>',
            close: '<path d="m6 6 12 12M18 6 6 18"/>',
            back: '<path d="m15 6-6 6 6 6"/>',
            next: '<path d="m9 6 6 6-6 6"/>',
            company: '<path d="M4 21V5l8-3v19M12 9l8 3v9M2 21h20M7 8h2m-2 4h2m-2 4h2m6-1h2m-2 3h2"/>',
            services: '<path d="m14 6 4-4 4 4-4 4M13 7l4 4-9 9a2.8 2.8 0 0 1-4-4zM5 3l4 4M3 5l4-2 2 4-4 4-2-6z"/>',
            contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
            career: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18m-11 0v2h4v-2"/>'
        };
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 24 24');
        s.setAttribute('fill', 'none');
        s.setAttribute('stroke', 'currentColor');
        s.setAttribute('stroke-width', '1.8');
        s.setAttribute('stroke-linecap', 'round');
        s.setAttribute('stroke-linejoin', 'round');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        s.innerHTML = paths[name];
        return s;
    };
    // Original vector mascot: industrial navy, teal and a small plus motif. Not a copy of the company logo.
    const robot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    robot.setAttribute('viewBox', '0 0 100 100');
    robot.setAttribute('class', 'mep-ar-mascot');
    robot.setAttribute('aria-hidden', 'true');
    robot.setAttribute('focusable', 'false');
    robot.innerHTML = `
    <ellipse cx="50" cy="93" rx="29" ry="4" fill="#06212e" opacity=".35"/>
    <rect x="34" y="72" width="32" height="19" rx="9" fill="#b4d2dc" stroke="#38616f" stroke-width="2"/>
    <path d="M45 82h10m-5-5v10" stroke="#096b70" stroke-width="3" stroke-linecap="round"/>
    <rect x="9" y="41" width="13" height="24" rx="6" fill="#55b5ba" stroke="#12394a" stroke-width="2"/>
    <rect x="78" y="41" width="13" height="24" rx="6" fill="#55b5ba" stroke="#12394a" stroke-width="2"/>
    <rect x="18" y="26" width="64" height="53" rx="17" fill="#e9f6f7" stroke="#436978" stroke-width="2"/>
    <rect x="25" y="34" width="50" height="36" rx="12" fill="#103747"/>
    <path d="M34 47h9m14 0h9" stroke="#95fff0" stroke-width="4" stroke-linecap="round" class="mep-ar-eyes"/>
    <path d="M43 58q7 7 14 0" stroke="#95fff0" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M31 28h38" stroke="#52b9be" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 26V16" stroke="#c4dbe0" stroke-width="3"/><circle cx="50" cy="12" r="5" fill="#70e1da"/>`;
    const panel = el('section', 'mep-ar-panel');
    panel.id = 'mep-ar-panel';
    panel.hidden = true;
    panel.setAttribute('aria-labelledby', 'mep-ar-title');
    const header = el('div', 'mep-ar-header');
    const headCopy = el('div', 'mep-ar-header-copy');
    const title = el('h2', 'mep-ar-title', 'Assistant Robot');
    title.id = 'mep-ar-title';
    headCopy.append(el('span', 'mep-ar-brand', 'MODERN ERA PLUS'), title, el('span', 'mep-ar-caption', 'Website guide'));
    const close = button('mep-ar-close', '', () => setOpen(false));
    close.setAttribute('aria-label', 'Close Assistant Robot');
    close.append(icon('close'));
    header.append(robot, headCopy, close);
    const body = el('div', 'mep-ar-body');
    body.tabIndex = 0;
    body.setAttribute('aria-label', 'Assistant information');
    panel.append(header, body);
    const toggle = button('mep-ar-toggle', '', () => setOpen(panel.hidden));
    toggle.setAttribute('aria-controls', panel.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.append(el('span', '', 'Assistant Robot'), icon('arrow'));
    root.append(panel, toggle);
    document.body.append(root);
    // All 17 service categories from the supplied website navigation, grouped into four menus.
    const services = [
        { name: 'Engineering & Fabrication', description: 'Design and engineering, structural fabrication, insulation, steel fabrication and automated orbital welding.', items: [
                ['Design & Engineering Services', 'design-engineering-services'], ['Structure Fabrication & Insulation Work', 'structure-fabrication-insulation-work'], ['Steel Fabrication', 'steel-fabrication'], ['Automated Orbital Welding Machine', 'automated-orbital-welding-machine']
            ] },
        { name: 'Construction & Modular Facilities', description: 'Laboratory construction and expandable house solutions.', items: [['Laboratory Construction', 'laboratory-construction'], ['Expandable House', 'expandable-house']] },
        { name: 'Living Quarters & Fit-out', description: 'Living-quarter refurbishment and fit-out, including interior finishes, fixtures and furniture.', items: [['Ceiling', 'ceiling'], ['Deck Covering', 'deck-covering'], ['Door', 'door'], ['Furniture', 'furniture'], ['Lighting Fixture', 'lighting-fixture'], ['Unit Toilet', 'unit-toilet'], ['Wall', 'wall']] },
        { name: 'Maintenance, Pipeworks & Supplies', description: 'Industrial hygiene, offshore and onshore drain and sewage lines, trenchless pipe solutions, and industrial supplies and safety equipment.', items: [['Industrial Hygiene Services', 'industrial-hygiene-services'], ['Offshore-Onshore Drain and Sewage Line', 'offshore-onshore-drain-and-sewage-line'], ['ASOE Trenchless Pipe Solution', 'asoe-trenchless-pipe-solution'], ['Supplies, Consumable Tools, PPE & Safety Equipment', 'supplies-consumable-tools-ppe-safety-equipment']] }
    ];
    const edits = window.MEP_EDITS || {};
    const contact = window.MEP_DATA?.contact || {};
    const careers = [
        { id: 'engineering', name: 'Engineering' },
        { id: 'general', name: 'General Worker' },
        { id: 'office', name: 'Officers' },
        { id: 'other', name: 'Other' }
    ].map(job => {
        const count = edits['careers.' + job.id] || 0;
        return { ...job, count, status: count ? count + ' Available' : 'Not Available' };
    });
    // Screenshot shows the account name but not its unique profile URL. Replace with the exact profile URL when supplied.
    const facebookUrl = 'https://www.facebook.com/search/people/?q=Modern%20Era%20Plus%20SB';
    let openedOnce = false;
    function setOpen(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.lastElementChild.replaceWith(icon(open ? 'down' : 'arrow'));
        if (open) {
            if (!openedOnce) {
                showHome(false);
                openedOnce = true;
            }
            close.focus({ preventScroll: true });
        }
        else
            toggle.focus({ preventScroll: true });
    }
    function screen(name, back, focus = true) {
        body.replaceChildren();
        body.scrollTop = 0;
        const content = el('div', 'mep-ar-content');
        if (back) {
            const b = button('mep-ar-back', 'Back', back);
            b.prepend(icon('back'));
            content.append(b);
        }
        const heading = el('h3', 'mep-ar-heading', name);
        heading.tabIndex = -1;
        content.append(heading);
        body.append(content);
        if (focus)
            heading.focus({ preventScroll: true });
        return content;
    }
    function menu(parent, name, handler, symbol, detail) {
        const b = button('mep-ar-choice', '', handler);
        if (symbol) {
            const span = el('span', 'mep-ar-menu-icon');
            span.append(icon(symbol));
            b.append(span);
        }
        const copy = el('span', 'mep-ar-choice-copy');
        copy.append(el('span', 'mep-ar-choice-name', name));
        if (detail)
            copy.append(el('span', 'mep-ar-choice-detail', detail));
        b.append(copy, icon('next'));
        parent.append(b);
    }
    function para(parent, text) { parent.append(el('p', 'mep-ar-text', text)); }
    function showHome(focus = true) {
        const c = screen('How can I help you?', null, focus);
        para(c, 'Welcome! Choose a topic below.');
        const list = el('div', 'mep-ar-menu');
        menu(list, 'Company Background', showCompany, 'company');
        menu(list, 'Services', showServices, 'services');
        menu(list, 'Contact', showContact, 'contact');
        menu(list, 'Careers', showCareers, 'career');
        c.append(list, el('p', 'mep-ar-note', 'Select an option to explore our website. This is a menu-based guide, not AI.'));
    }
    function showCompany() {
        const c = screen('Company Background', showHome);
        para(c, 'Modern Era Plus Sdn. Bhd. is a Malaysian-owned company established in 2012 and based in Miri, Sarawak, Malaysia.');
        para(c, 'We support offshore and onshore industrial facilities and project teams with engineering, construction, fabrication, maintenance, living-quarter refurbishment and technical services.');
        para(c, 'Our approach emphasises quality, competency, safety, effective problem-solving and dependable project delivery.');
        c.append(link('Explore our company', 'about.html'));
    }
    function showServices() {
        const c = screen('Services', showHome);
        para(c, 'Explore our 17 service categories in four groups.');
        const list = el('div', 'mep-ar-menu');
        services.forEach(g => menu(list, g.name, () => showServiceGroup(g), null, `${g.items.length} services`));
        c.append(list, link('View all capabilities', 'services.html'));
    }
    function showServiceGroup(group) {
        const c = screen(group.name, showServices);
        para(c, group.description);
        const list = el('ul', 'mep-ar-service-list');
        group.items.forEach(([name, slug]) => { const li = el('li'); li.append(link(name, 'service.html?service=' + slug)); list.append(li); });
        c.append(list, link('View all capabilities', 'services.html'));
    }
    function showContact() {
        const c = screen('Contact', showHome);
        para(c, 'Modern Era Plus Sdn. Bhd. | Miri Office');
        const data = el('dl', 'mep-ar-contact');
        function field(label, value) { const dt = el('dt', '', label), dd = el('dd'); if (typeof value === 'string')
            dd.textContent = value;
        else
            dd.append(value); data.append(dt, dd); }
        field('Address', contact.office || 'Lot 1980–1981, Block 5, Kuala Baram District, Senadin, 98000 Miri, Sarawak, Malaysia');
        field('Telephone', link(contact.tel || '+60 85-665028', 'tel:' + (contact.tel || '+6085665028').replace(/[^+\d]/g, '')));
        field('Fax', contact.fax || '+60 85-628002');
        field('Email', link(contact.email || 'moderneraplus@gmail.com', 'mailto:' + (contact.email || 'moderneraplus@gmail.com')));
        field('Facebook', link('Modern Era Plus SB (Find on Facebook)', facebookUrl, true));
        c.append(data, link('View office location', 'https://www.google.com/maps/search/?api=1&query=Lot+1980+1981+Block+5+Senadin+Miri+Sarawak', true), link('Visit Contact page', 'contact.html'));
    }
    function showCareers() {
        const c = screen('Careers', showHome);
        para(c, 'Choose a job category to check current vacancies.');
        const list = el('div', 'mep-ar-menu');
        careers.forEach(job => {
            menu(list, job.name, () => showCareer(job), null, job.status);
            if (job.count) list.lastElementChild.classList.add('mep-ar-has-vacancies');
        });
        c.append(list, el('p', 'mep-ar-note', 'Current vacancies will be updated when positions become available.'));
    }
    function showCareer(job) {
        const c = screen(job.name, showCareers);
        c.append(el('div', 'mep-ar-job-status' + (job.count ? ' mep-ar-has-vacancies' : ''), job.status));
        para(c, job.status === 'Not Available' ? 'There are currently no advertised vacancies in this category. Please check back for future updates.' : 'Please contact our office for further information.');
        // Enquiries are independent of vacancy status. Match Contact:
        // Gmail on desktop, the device's registered email handler on mobile.
        const recipient = contact.email || 'moderneraplus@gmail.com';
        const subjectRole = ({ Engineering: 'Engineer', Officers: 'Officer' })[job.name] || job.name;
        const subject = `Career Enquiry (${subjectRole})`;
        const mailto = `mailto:${recipient}?subject=${encodeURIComponent(subject)}`;
        const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}`;
        const desktop = window.matchMedia('(min-width: 901px)').matches;
        c.append(link('Career Enquiry', desktop ? gmail : mailto));
        c.append(el('p', 'mep-ar-note', 'You may send an enquiry even when no vacancies are advertised. Your email subject will be filled in automatically.'));
    }
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
    } });
})();
