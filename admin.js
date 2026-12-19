import { recordEditor } from './assets/js/project-records-editor.js?v=2.11.2';
import { validateRecords } from './assets/js/project-records-model.js?v=2.11.2';
(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    // Keep the public site responsive, but restrict the editor to desktop devices.
    const ua = navigator.userAgent || '';
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const mobileDevice = navigator.userAgentData?.mobile === true ||
        /Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|BlackBerry|BB10|webOS|Opera Mini|Opera Mobi|Kindle|Silk|Tablet/i.test(ua) ||
        /Android|iOS|iPhone|iPad|iPod/i.test(platform) ||
        (/Mac/i.test(platform) && navigator.maxTouchPoints > 1) ||
        (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse) and (hover: none)').matches &&
            Math.min(screen.width, screen.height) < 800);
    const desktopDevice = /Windows|Macintosh|MacIntel|MacPPC|Linux|X11|CrOS|Chrome OS/i.test(ua + ' ' + platform);
    if (mobileDevice || !desktopDevice) {
        $('desktop-required').hidden = false;
        return;
    }
    if (/^(www\.)?moderneraplus\.com\.my$/i.test(location.hostname) || location.hostname.endsWith('.github.io')) {
        $('render-required').hidden = false;
        return;
    }
    $('signin').hidden = false;
    const loginForm = $('login-form'), pageSelect = $('page'), filter = $('filter'), preview = $('preview');
    const publishButton = $('publish');
    const previewKey = 'mep-editor-preview';
    const blobs = new Map();
    let token, registry, draft, revision, baseCommit, timer, busy = false, dirty = false;
    const notes = {
        index: 'Edit the two-photo slideshow here. Engineering and maintenance covers follow their Capability galleries. The catalogue spotlight covers stay fixed. Edit the project montage in Projects and the video in ASOE Technology.',
        about: 'Company branding stays fixed. Edit the Company Activities archive on its separate Company Activities page. The three Quick effects can each display one optional photo.',
        activities: 'Edit the white activity section: its archive label, title, description and back-link text. Add, replace, remove or reorder up to 20 photographs. The top banner, navigation and footer stay fixed.',
        technology: 'The Pipe-in-Liner first photo also appears on Home and as the video poster. ASOE reference diagrams are edited in the ASOE Trenchless Pipe Solution capability.',
        careers: 'Set each vacancy count. Zero shows Not Available. A positive count shows a green indicator in the Assistant Robot.',
        contact: 'The office telephone and email edit the matching links and Assistant Robot details.',
        projects: 'The Progress You Can See photo also appears on Home. Capability galleries below it follow their corresponding Capability pages. Open Review Records / Project table & chart here, or select View records and Edit project records & chart inside the preview. Edit up to 42 records; chart bars and year totals follow the dates.'
    };
    const fileOptions = {
        image: { types: ['image/jpeg','image/png','image/webp'], accept: '.jpg,.jpeg,.png,.webp', limit: 8 },
        video: { types: ['video/mp4'], accept: '.mp4', limit: 64 },
        pdf: { types: ['application/pdf'], accept: '.pdf', limit: 15 }
    };
    const el = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    };
    function button(label, handler) {
        const control = el('button',label);
        control.type = 'button';
        control.addEventListener('click',handler);
        return control;
    }
    function message(text, error = false) {
        const target = token ? $('publish-message') : $('login-message');
        target.textContent = text;
        target.dataset.error = String(error);
    }
    async function request(action,method='GET',body,type='application/json') {
        const headers = {Accept:'application/json'};
        if (token) headers.Authorization = 'Bearer ' + token;
        if (body !== undefined) headers['Content-Type'] = type;
        const response = await fetch('/api/admin/' + action,{method,headers,body});
        let data;
        try { data = await response.json(); }
        catch { throw new Error('The Admin service returned an unexpected response. Try again after it has finished starting or deploying.'); }
        if (!response.ok) throw Object.assign(new Error(data.error), {status:response.status});
        return data;
    }
    function release() {
        if (token) fetch('/api/admin/logout',{
            method:'POST',headers:{Authorization:'Bearer '+token},keepalive:true
        }).catch(() => {});
        token = null;
    }
    function closeEditor() {
        release();
        clearInterval(timer);
        blobs.forEach(item => URL.revokeObjectURL(item.href));
        blobs.clear();
        sessionStorage.removeItem(previewKey);
        preview.removeAttribute('src');
        $('editor').hidden = true;
        $('logout').hidden = true;
        $('signin').hidden = false;
        dirty = false;
    }
    function setBusy(state) {
        busy = state;
        $('fields').inert = state;
        preview.inert = state;
        publishButton.disabled = state || !dirty;
    }
    function change(key,value) {
        draft[key] = value;
        dirty = true;
        publishButton.disabled = busy;
        message('Unpublished changes.');
        if (registry.fields[key]?.kind === 'projectRecords') cachePreviewValues();
    }
    function syncProjectRecords(key, value) {
        preview.contentWindow?.postMessage({type:'mep-sync-project-records',key,value},location.origin);
    }
    function previewURL() {
        const page = registry.pages.find(item => item.id === pageSelect.value);
        const url = new URL(page.url,location.href);
        url.searchParams.set('editor-preview','1');
        return url.href;
    }
    function cachePreviewValues() {
        const values = Object.fromEntries(Object.entries(draft).map(([key,value]) => [
            key, Array.isArray(value) ? value.map(item => ({...item,url:blobs.get(item.url)?.href || item.url})) : value
        ]));
        sessionStorage.setItem(previewKey, JSON.stringify(values));
    }
    function refreshPreview() {
        cachePreviewValues();
        preview.src = previewURL();
    }
    loginForm.addEventListener('submit',async event => {
        event.preventDefault();
        const signIn = loginForm.querySelector('button');
        signIn.disabled = true;
        const credentials = Object.fromEntries(new FormData(loginForm));
        loginForm.elements.password.value = '';
        message('Signing in…');
        try {
            const login = await request('login','POST',JSON.stringify(credentials));
            token = login.token;
            const content = await request('content');
            registry = content.registry;
            draft = content.values;
            revision = content.revision;
            baseCommit = content.baseCommit;
            pageSelect.replaceChildren(...registry.pages.map(page => new Option(page.title,page.id)));
            filter.value = '';
            $('signin').hidden = true;
            $('logout').hidden = false;
            $('editor').hidden = false;
            setBusy(false);
            render();
            refreshPreview();
            message('Ready to edit and publish to GitHub.');
            timer = setInterval(async () => {
                try { await request('session','POST'); }
                catch (error) {
                    if (error.status === 401) {
                        closeEditor();
                        message('Session expired. Sign in again.',true);
                    }
                }
            },35000);
        } catch (error) {
            closeEditor();
            message(error.message || 'The server did not respond.',true);
        } finally { signIn.disabled = false; }
    });
    function render() {
        const id = pageSelect.value;
        const previous = [...$('fields').querySelectorAll('details[open]')].map(item => item.dataset.section);
        const q = filter.value.trim().toLowerCase();
        const sections = new Map();
        $('page-notes').textContent = notes[id] || (id.startsWith('cap:') ? 'Up to 20 photos. The first photo is used on linked previews.' : '');
        $('fields').replaceChildren();
        for (const [key,field] of Object.entries(registry.fields)) {
            if (field.page !== id || (q && !(field.label+' '+field.section).toLowerCase().includes(q))) continue;
            if (!sections.has(field.section)) {
                const group = el('details');
                group.dataset.section = field.section;
                group.open = Boolean(q) || previous.includes(field.section) || sections.size === 0 || field.kind === 'media';
                group.append(el('summary',field.section));
                $('fields').append(group);
                sections.set(field.section,group);
            }
            const card = el('div',undefined,'field');
            card.dataset.field = key;
            if (field.kind === 'projectRecords') {
                const host = el('div');
                recordEditor(host,draft[key] ?? field.default,field.limit,value => { change(key,value); syncProjectRecords(key,value); });
                card.append(host);
            } else card.append(field.kind === 'media' ? mediaField(key,field) : textField(key,field));
            if (Object.hasOwn(draft,key)) {
                card.append(button('Restore original',() => {
                    delete draft[key];
                    dirty = true;
                    publishButton.disabled = busy;
                    message('Unpublished changes.');
                    render();
                    if (field.kind === 'projectRecords') { cachePreviewValues(); syncProjectRecords(key,field.default); }
                }));
            }
            sections.get(field.section).append(card);
        }
        if (!sections.size) $('fields').append(el('p','No matching fields.'));
    }
    function textField(key,field) {
        const label = el('label',field.label);
        const input = el(field.kind === 'text' && (field.multiline || field.default.length > 85) ? 'textarea' : 'input');
        if (field.kind === 'number') {
            input.type = 'number';
            input.min = 0;
            input.max = 9999;
            input.step = 1;
        } else if (field.format === 'email' || field.format === 'tel') input.type = field.format;
        if (field.max) input.maxLength = field.max;
        input.value = draft[key] ?? field.default;
        input.addEventListener('input',() => {
            const value = field.kind === 'number' ? input.valueAsNumber : input.value;
            if (field.kind !== 'number' || Number.isInteger(value) && value >= 0 && value <= 9999)
                change(key,value);
        });
        input.addEventListener('change',() => {
            if (field.kind === 'number') input.value = draft[key] ?? field.default;
        });
        label.append(input);
        return label;
    }
    function mediaField(key, field) {
        const wrapper = el('div');
        const items = draft[key] ?? field.default;
        wrapper.append(el('strong',field.label + ' · ' + items.length + '/' + field.limit));
        const list = el('ol',undefined,'asset-list');
        const format = fileOptions[field.mediaType];
        const uploadInput = el('input');
        uploadInput.type = 'file';
        uploadInput.accept = format.accept;
        uploadInput.hidden = true;
        let replaceIndex = null;
        const pick = index => { replaceIndex = index; uploadInput.value = ''; uploadInput.click(); };
        function update(array) { change(key,array); render(); }
        uploadInput.addEventListener('change',async () => {
            const file = uploadInput.files[0];
            if (!file) return;
            const type = format.types.includes(file.type) ? file.type : null;
            if (!type || file.size > format.limit * 1024 ** 2) {
                message('Choose ' + format.accept + ' up to ' + format.limit + ' MiB.',true);
                return;
            }
            const href = URL.createObjectURL(file);
            let adopted = false;
            setBusy(true);
            message('Uploading ' + file.name + '…');
            try {
                let width = 0, height = 0;
                if (field.mediaType === 'image') {
                    const img = new Image();
                    img.src = href;
                    await img.decode();
                    width = img.naturalWidth;
                    height = img.naturalHeight;
                }
                const result = await request('upload','POST',file,type);
                blobs.set(result.url,{href,name:file.name});
                adopted = true;
                const next = [...items], item = { url:result.url,width,height };
                if (replaceIndex === null) next.push(item);
                else next[replaceIndex] = item;
                update(next);
                refreshPreview();
            } catch (error) { message(error.message || 'Upload failed.',true); }
            finally {
                if (!adopted) URL.revokeObjectURL(href);
                setBusy(false);
            }
        });
        items.forEach((item,index) => {
            const row = el('li',undefined,'asset');
            const local = blobs.get(item.url);
            if (field.mediaType === 'image') {
                const image = el('img');
                image.src = local?.href || item.url;
                image.alt = field.label + ' ' + (index+1);
                row.append(image);
            } else row.append(el('span',local?.name || (item.url.startsWith('assets/admin-published/') ? 'Uploaded file' : item.url.split('/').pop()),'file-label'));
            const actions = el('div',undefined,'asset-actions');
            actions.append(
                button('Replace',() => pick(index)),
                button('Remove',() => { update(items.filter((_, i) => i !== index)); refreshPreview(); })
            );
            if (index > 0) actions.append(button('Move up',() => {
                const next = [...items];
                [next[index-1],next[index]] = [next[index],next[index-1]];
                update(next);
                refreshPreview();
            }));
            row.append(actions);
            list.append(row);
        });
        wrapper.append(list,uploadInput);
        if (items.length < field.limit) wrapper.append(button('Add ' + (field.mediaType === 'image' ? 'photo' : 'file'),() => pick(null)));
        return wrapper;
    }
    publishButton.addEventListener('click',async () => {
        try {
            for (const [key,value] of Object.entries(draft)) if (registry.fields[key]?.kind === 'projectRecords') validateRecords(value,registry.fields[key].limit);
        } catch (error) { message(error.message,true); return; }
        setBusy(true);
        message('Publishing…');
        try {
            const result = await request('content','PUT',JSON.stringify({revision,baseCommit,values:draft}));
            draft = result.values;
            revision = result.revision;
            baseCommit = result.baseCommit;
            dirty = false;
            blobs.forEach(item => URL.revokeObjectURL(item.href));
            blobs.clear();
            render();
            refreshPreview();
            message('Published to GitHub (' + result.baseCommit.slice(0,7) + '). Wait for GitHub Pages to finish deployment, then refresh the official website.');
        } catch (error) { message(error.message || 'Publishing failed.',true); }
        finally { setBusy(false); }
    });
    pageSelect.addEventListener('change',() => { filter.value = ''; render(); refreshPreview(); });
    filter.addEventListener('input',render);
    $('refresh-preview').addEventListener('click',refreshPreview);
    addEventListener('message',event => {
        if (!token || busy || event.origin !== location.origin || event.source !== preview.contentWindow || !Object.hasOwn(registry.fields,event.data?.key)) return;
        if (event.data.type === 'mep-edit-project-records' && registry.fields[event.data.key].kind === 'projectRecords') {
            const val=event.data.value;
            if (!val || !Array.isArray(val.rows) || val.rows.length>registry.fields[event.data.key].limit) return;
            change(event.data.key,val);
            render();
            return;
        }
        if(event.data.type !== 'mep-edit-field') return;
        const key = event.data.key;
        pageSelect.value = registry.fields[key].page;
        filter.value = '';
        render();
        const field = $('fields').querySelector('[data-field="' + CSS.escape(key) + '"]');
        field.closest('details').open = true;
        field.querySelector('input,textarea')?.focus();
    });
    $('logout').addEventListener('click',() => {
        if (!busy && (!dirty || confirm('Discard unpublished changes and sign out?'))) closeEditor();
    });
    addEventListener('beforeunload',event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
    addEventListener('pagehide',release);
    addEventListener('pageshow',event => { if (event.persisted && !token) closeEditor(); });
})();
