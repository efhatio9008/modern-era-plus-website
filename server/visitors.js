// Independent anonymous visitor store. Never stores MAC addresses or IP addresses.
// On Render, external Redis or a configured persistent disk is required.
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const fail = (status,message) => Object.assign(new Error(message),{status});
const key = 'mep:visitors:v1';
const idPattern = /^[0-9a-f]{32}$/;
const officialOrigins = new Set([
    'https://moderneraplus.com.my',
    'https://www.moderneraplus.com.my',
    'https://modern-era-plus-website.onrender.com'
]);

export function createVisitorStore(env=process.env, fetcher=globalThis.fetch) {
    const redisURL = env.UPSTASH_REDIS_REST_URL?.trim();
    const redisToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (redisURL && redisToken) {
        let url;
        try { url = new URL(redisURL); } catch { return null; }
        if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
        const endpoint = url.href.replace(/\/$/,'') + '/pipeline';
        return {
            async register(id) {
                try {
                    const response = await fetcher(endpoint,{
                        method:'POST', redirect:'error', signal:AbortSignal.timeout(15000),
                        headers:{Authorization:'Bearer '+redisToken,'Content-Type':'application/json'},
                        body:JSON.stringify([['SADD',key,id],['SCARD',key]])
                    });
                    if (!response.ok) throw new Error();
                    const data = await response.json();
                    if (!Array.isArray(data) || data.length !== 2 ||
                        ![0,1].includes(data[0]?.result) || !Number.isSafeInteger(data[1]?.result) ||
                        data[1].result < 1 || data.some(r=>r.error)) throw new Error();
                    return data[1].result;
                } catch { throw fail(503,'Visitor count temporarily unavailable.'); }
            }
        };
    }
    // Do not silently count into ephemeral Render storage.
    if (redisURL || redisToken || (env.RENDER && !env.MEP_VISITOR_DB)) return null;
    const path = resolve(env.MEP_VISITOR_DB || 'data/visitors.sqlite');
    try {
        mkdirSync(dirname(path),{recursive:true});
        const db = new DatabaseSync(path);
        db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS visitors (id TEXT PRIMARY KEY) WITHOUT ROWID;');
        const insert = db.prepare('INSERT OR IGNORE INTO visitors (id) VALUES (?)');
        const count = db.prepare('SELECT COUNT(*) AS total FROM visitors');
        return {
            register(id) {
                // SQLite serializes writes; the primary key prevents counting twice.
                insert.run(id);
                return count.get().total;
            },
            close() { db.close(); }
        };
    } catch { return null; }
}

export function createVisitorAPI(store, readJSON, json) {
    return async function visitors(req,res) {
        const origin = req.headers.origin;
        res.setHeader('Vary','Origin');
        res.setHeader('Cache-Control','no-store');
        if (origin) {
            let allowed = officialOrigins.has(origin);
            try {
                const parsed = new URL(origin);
                allowed ||= parsed.host === req.headers.host &&
                    ['http:','https:'].includes(parsed.protocol) && parsed.origin === origin;
            } catch {}
            if (!allowed) throw fail(403,'Origin not allowed.');
            res.setHeader('Access-Control-Allow-Origin',origin);
        }
        if (req.method === 'OPTIONS') {
            res.writeHead(204,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});
            return res.end();
        }
        if (req.method !== 'POST') throw fail(405,'Method not allowed.');
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) throw fail(415,'JSON required.');
        const input = await readJSON(req,256);
        if (typeof input?.id !== 'string' || !idPattern.test(input.id)) throw fail(400,'Invalid visitor ID.');
        if (!store) throw fail(503,'Visitor storage is not configured.');
        const id = createHash('sha256').update(input.id).digest('hex');
        const total = await store.register(id);
        return json(res,200,{total});
    };
}
