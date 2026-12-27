import { createServer } from 'node:http';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStorage } from './server/storage.js';
import { createVisitorStore, createVisitorAPI } from './server/visitors.js';
import { checkMedia, mediaPattern, registry, uploadLimits, validateContent } from './server/content.js';
import { createGithubClient, decodePublished } from './server/github.js';

const root = fileURLToPath(new URL('./', import.meta.url));
const env = process.env;
const verifier = /^([0-9a-f]{32}):([0-9a-f]{128})$/i.exec(env.MEP_PASSWORD_VERIFIER || '');
const username = env.MEP_USERNAME?.trim().toLowerCase();
if (!verifier || !username) throw new Error('Set MEP_USERNAME and MEP_PASSWORD_VERIFIER.');
const salt = Buffer.from(verifier[1], 'hex'), expected = Buffer.from(verifier[2], 'hex');
const derive = promisify(scrypt);
const github = createGithubClient(env.MEP_GITHUB_TOKEN);
const db = await openStorage();
const visitors = createVisitorAPI(createVisitorStore(env), readJSON, json);
let published = decodePublished(await readFile(resolve(root,'data/published-content.js'),'utf8'));
const sessionDuration = 180000;
const loginAttempts = [];
let checking = 0, uploading = false, publishing = false;

const mimeTypes = {
    '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
    '.txt':'text/plain; charset=utf-8', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg',
    '.jpeg':'image/jpeg', '.avif':'image/avif', '.svg':'image/svg+xml', '.ico':'image/x-icon',
    '.woff':'font/woff', '.woff2':'font/woff2', '.mp4':'video/mp4', '.pdf':'application/pdf'
};
const publicRoot = new Set([
    'index.html','404.html','about.html','activities.html','contact.html','hse.html','projects.html','service.html','services.html',
    'technology.html','admin.html','admin.js','admin.css','app.js','site-content.js','style.css','assistant-robot.css','assistant-robot.js',
    'card-effects.js','card-effects.css','client-slides.js','client-slides.css','hero-motion.js','hero-motion.css',
    'image-effects.js','image-effects.css','quick-preview.js','quick-preview.css','quick-preview-complete.jpg','robots.txt','data/catalog.js','data/published-content.js'
]);
const hash = token => createHash('sha256').update(token).digest('hex');
const failure = (status,message) => Object.assign(new Error(message), { status });

function json(res, status, value) {
    res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(JSON.stringify(value));
}

async function readBody(req, limit) {
    if (Number(req.headers['content-length']) > limit) {
        req.resume();
        throw failure(413, 'File or request is too large.');
    }
    const parts = [];
    let size = 0;
    for await (const part of req.iterator({ destroyOnReturn:false })) {
        size += part.length;
        if (size > limit) {
            req.resume();
            throw failure(413, 'File or request is too large.');
        }
        parts.push(part);
    }
    return Buffer.concat(parts, size);
}

async function readJSON(req, limit) {
    const raw = await readBody(req, limit);
    try { return JSON.parse(raw.toString('utf8')); }
    catch { throw failure(400,'Invalid request data.'); }
}

async function login(req, res) {
    const input = await readJSON(req, 4096);
    if (typeof input?.username !== 'string' || typeof input?.password !== 'string' ||
        Buffer.byteLength(input.password) > 1024) throw failure(400,'Enter a username and password.');
    const now = Date.now();
    while (loginAttempts.length && now - loginAttempts[0] >= 60000) loginAttempts.shift();
    if (loginAttempts.length >= 10 || checking >= 2) throw failure(429,'Too many attempts. Try again in a minute.');
    loginAttempts.push(now);
    checking++;
    try {
        const actual = await derive(input.password, salt, expected.length);
        if (!timingSafeEqual(expected, actual) || input.username.trim().toLowerCase() !== username)
            throw failure(401,'Incorrect username or password.');
        const token = randomBytes(32).toString('hex');
        if (!await db.claim(hash(token), Date.now(), Date.now() + sessionDuration))
            throw failure(409,'This account is already signed in. Close the other Admin tab or sign out there first.');
        json(res, 200, { token });
    } finally { checking--; }
}

function rangeFor(req,res,size) {
    let start = 0, end = size - 1;
    if (req.headers.range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if (m && (m[1] || m[2])) {
            start = m[1] ? Number(m[1]) : Math.max(0,size-Number(m[2]));
            end = m[1] && m[2] ? Math.min(size-1,Number(m[2])) : size-1;
        }
        if (!m || (!m[1] && !m[2]) || start >= size || end < start) {
            res.writeHead(416, {'Content-Range':'bytes */'+size});
            res.end();
            return;
        }
    }
    return { start, end, size, partial: Boolean(req.headers.range) };
}

function mediaHeaders(res,type,range) {
    const headers = {
        'Content-Type':type, 'Content-Length':range.end-range.start+1,
        'Accept-Ranges':'bytes', 'Cache-Control':'no-cache'
    };
    if (range.partial) headers['Content-Range'] = `bytes ${range.start}-${range.end}/${range.size}`;
    if (type === 'application/pdf') headers['Content-Security-Policy'] = "sandbox";
    res.writeHead(range.partial ? 206 : 200, headers);
}

async function staticFile(req,res,pathname) {
    let name = decodeURIComponent(pathname).slice(1);
    if (!name) name = 'index.html';
    const ext = extname(name).toLowerCase(), type = mimeTypes[ext];
    let file = resolve(root,name);
    if (!type || !file.startsWith(root.endsWith(sep) ? root : root+sep) ||
        !(publicRoot.has(name) || /^(assets|libraries)\//.test(name) && !name.split('/').some(part => part.startsWith('.')))) {
        res.writeHead(404, { 'Content-Type':mimeTypes['.html'] });
        return res.end(req.method === 'HEAD' ? undefined : await readFile(resolve(root,'404.html')));
    }
    const managed = mediaPattern.test(name);
    if (managed) {
        if (!published.refs.has(name)) throw failure(404,'Media not published.');
        const cached = db.publishedFile(name);
        if (cached) file = cached.file;
    }
    let meta;
    try { meta = await stat(file); }
    catch (error) {
        if (error.code === 'ENOENT' && managed) {
            // GitHub Pages serves committed files after its deployment completes.
            res.writeHead(302,{'Location':'https://moderneraplus.com.my/'+name,'Cache-Control':'no-store'});
            return res.end();
        }
        if (error.code === 'ENOENT') throw failure(404,'File not found.');
        throw error;
    }
    if (!meta.isFile()) throw failure(404,'File not found.');
    if (ext === '.html') {
        const source = await readFile(file,'utf8');
        const data = JSON.stringify(published.values).replace(/</g,'\\u003c');
        const html = source.replace('</head>', () => `<script type="application/json" id="mep-published-content">${data}</script>\n</head>`);
        res.writeHead(200,{ 'Content-Type':type, 'Cache-Control':'no-cache' });
        return res.end(req.method === 'HEAD' ? undefined : html);
    }
    const range = rangeFor(req,res,meta.size);
    if (!range) return;
    mediaHeaders(res,type,range);
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file,{start:range.start,end:range.end});
    stream.on('error',() => res.destroy());
    res.on('close',() => stream.destroy());
    stream.pipe(res);
}

// User-agent/client-hint checks enforce the desktop-only editor policy for
// ordinary browsers. These headers are not hardware authentication.
function desktopAdminRequest(req) {
    const ua = String(req.headers['user-agent'] || '');
    const platform = String(req.headers['sec-ch-ua-platform'] || '');
    if (req.headers['sec-ch-ua-mobile'] === '?1' ||
        /Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|BlackBerry|BB10|webOS|Opera Mini|Opera Mobi|Kindle|Silk|Tablet/i.test(ua) ||
        /Android|iOS/i.test(platform)) return false;
    return /Windows|Macintosh|Linux|X11|CrOS|Chrome OS/i.test(ua);
}

async function api(req,res,pathname) {
    const method = req.method;
    if (req.headers.origin) {
        let origin;
        try { origin=new URL(req.headers.origin); }
        catch { throw failure(403,'Use the admin page on this website.'); }
        if (origin.host!==req.headers.host) throw failure(403,'Use the admin page on this website.');
    }
    // Allow logout from any device to release an existing session, but block
    // login, content access, upload, session renewal and publishing on mobile.
    if (!(pathname === '/api/admin/logout' && method === 'POST') && !desktopAdminRequest(req))
        throw failure(403,'Admin access is only available on a desktop or laptop computer.');
    if (pathname === '/api/admin/login' && method === 'POST') return login(req,res);
    const token = req.headers.authorization?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (pathname === '/api/admin/logout' && method === 'POST') {
        if (token) await db.logout(hash(token));
        return json(res,200,{ok:true});
    }
    const now = Date.now(), owner = token && hash(token);
    if (!owner || !await db.renew(owner,now,now + sessionDuration)) throw failure(401,'Session expired. Sign in again.');
    if (pathname === '/api/admin/session' && method === 'POST') return json(res,200,{ok:true});
    if (pathname === '/api/admin/content' && method === 'GET') {
        if (publishing) throw failure(409,'A publication is in progress. Wait and try again.');
        published = await github.snapshot();
        db.assert(owner);
        return json(res,200,{revision:published.revision,values:published.values,baseCommit:published.baseCommit,registry});
    }
    if (pathname === '/api/admin/upload' && method === 'POST') {
        const type = req.headers['content-type'];
        if (!Object.hasOwn(uploadLimits,type)) throw failure(415,'Choose a JPG, PNG, WebP, PDF or MP4 file.');
        if (uploading || publishing) throw failure(429,'Another upload or publication is still running. Try again.');
        uploading = true;
        try {
            const body = await readBody(req,uploadLimits[type]);
            if (!checkMedia(type,body)) throw failure(400,'The contents do not match the selected file format.');
            const url = await db.upload(type,body,owner);
            return json(res,201,{url});
        } finally { uploading = false; }
    }
    if (pathname === '/api/admin/content' && method === 'PUT') {
        if (uploading || publishing) throw failure(429,'Another upload or publication is still running.');
        publishing = true;
        try {
            const input = await readJSON(req,2*1024**2);
            if (!Number.isSafeInteger(input?.revision) || input.revision < 0 || !/^[0-9a-f]{40}$/.test(input.baseCommit || ''))
                throw failure(400,'Invalid revision or commit. Reload the editor.');
            const previous = await github.snapshot();
            if (input.revision !== previous.revision || input.baseCommit !== previous.baseCommit)
                throw failure(409,'GitHub has changed since the editor was loaded. Sign out and sign in again before publishing.');
            const result = validateContent(input.values);
            const staged = db.files(owner);
            for (const path of result.refs.keys()) {
                if (!previous.refs.has(path) && !staged.has(path))
                    throw failure(400,'A new file is missing. Upload it again before publishing.');
            }
            const committed = await github.publish(previous,result,staged,()=>db.assert(owner));
            published = committed;
            await db.complete(owner,committed.refs);
            return json(res,200,{revision:committed.revision,values:committed.values,baseCommit:committed.baseCommit});
        } finally { publishing = false; }
    }
    throw failure(404,'Route not found.');
}

const server = createServer(async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    try {
        const { pathname } = new URL(req.url,'http://localhost');
        if (pathname === '/api/visitors') return await visitors(req,res);
        if (pathname.startsWith('/api/admin/')) return await api(req,res,pathname);
        if (req.method !== 'GET' && req.method !== 'HEAD') throw failure(405,'Method not allowed.');
        if (pathname === '/health') return json(res,200,{status:'ok'});
        return await staticFile(req,res,pathname);
    } catch (error) {
        if (!error.status) console.error('Request failed:',error.code || error.name);
        if (res.headersSent) res.destroy();
        else if (!res.destroyed) json(res,error.status || 500,{error:error.status ? error.message : 'The server could not complete the request.'});
    }
});
server.listen(Number(env.PORT || 8890),env.RENDER ? '0.0.0.0' : '127.0.0.1',() => console.log('Modern Era Plus V2.11 GitHub publisher is ready.'));
