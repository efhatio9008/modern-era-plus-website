import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export async function openStorage(env) {
    let use, transaction, prefix = '', bytes = 'blob';
    if (env.DATABASE_URL) {
        const { Pool } = await import('pg');
        const pool = new Pool({ connectionString: env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 });
        pool.on('error', error => console.error('Database connection:', error.code || 'unavailable'));
        const run = client => async (sql, params = []) => (await client.query(sql, params)).rows;
        use = run(pool);
        transaction = async fn => {
            const client = await pool.connect();
            try {
                await client.query('BEGIN');
                const result = await fn(run(client));
                await client.query('COMMIT');
                return result;
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally { client.release(); }
        };
        await use('CREATE SCHEMA IF NOT EXISTS modern_era_plus');
        prefix = 'modern_era_plus.';
        bytes = 'bytea';
    } else {
        if (env.RENDER || env.MEP_STORAGE !== 'sqlite') throw new Error('Set DATABASE_URL, or MEP_STORAGE=sqlite for local testing.');
        const { DatabaseSync } = await import('node:sqlite');
        const dir = join(homedir(), '.modern-era-plus');
        if (!env.MEP_SQLITE_PATH) await mkdir(dir, { recursive: true });
        const db = new DatabaseSync(env.MEP_SQLITE_PATH || join(dir, 'content.sqlite'));
        db.exec('PRAGMA busy_timeout=4000');
        db.exec('PRAGMA journal_mode=WAL');
        const connection = async (sql, params = []) => {
            const statement = db.prepare(sql);
            if (!params.length) return statement.all();
            const bindings = Object.fromEntries(params.map((arg, i) => [String(i + 1), arg]));
            return statement.all(bindings);
        };
        let pending = Promise.resolve();
        transaction = fn => {
            const result = pending.then(async () => {
                db.exec('BEGIN IMMEDIATE');
                try {
                    const value = await fn(connection);
                    db.exec('COMMIT');
                    return value;
                } catch (error) { db.exec('ROLLBACK'); throw error; }
            });
            pending = result.catch(() => {});
            return result;
        };
        // All independent reads and writes wait for an in-progress local transaction.
        use = async (...args) => { await pending; return connection(...args); };
    }

    const content = prefix + 'published_content', media = prefix + 'media', sessions = prefix + 'admin_session';
    await use(`CREATE TABLE IF NOT EXISTS ${content} (slot integer PRIMARY KEY, revision integer NOT NULL, entries text NOT NULL)`);
    await use(`CREATE TABLE IF NOT EXISTS ${media} (
        id text PRIMARY KEY, type text NOT NULL, size integer NOT NULL, body ${bytes} NOT NULL,
        owner text, live integer NOT NULL DEFAULT 0, changed_at bigint NOT NULL
    )`);
    await use(`CREATE TABLE IF NOT EXISTS ${sessions} (slot integer PRIMARY KEY, token text NOT NULL, expires_at bigint NOT NULL)`);
    await use(`INSERT INTO ${content} VALUES (1, 0, '{}') ON CONFLICT (slot) DO NOTHING`);
    const slice = env.DATABASE_URL ? 'substring(body FROM $2::integer FOR $3::integer)' : 'substr(body,$2,$3)';
    return {
        async snapshot() {
            const [row] = await use(`SELECT revision,entries FROM ${content} WHERE slot=1`);
            return { revision: row.revision, values: JSON.parse(row.entries) };
        },
        async claim(token, now, until) {
            const rows = await use(`INSERT INTO ${sessions} (slot,token,expires_at) VALUES (1,$1,$2)
                ON CONFLICT (slot) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at
                WHERE ${sessions}.expires_at <= $3 RETURNING slot`, [token, until, now]);
            return rows.length > 0;
        },
        async renew(token, now, until) {
            const rows = await use(`UPDATE ${sessions} SET expires_at=$3 WHERE slot=1 AND token=$1 AND expires_at>$2 RETURNING slot`, [token, now, until]);
            return rows.length > 0;
        },
        async logout(token) {
            await use(`DELETE FROM ${sessions} WHERE slot=1 AND token=$1`, [token]);
        },
        async upload(id, type, body, owner, now) {
            await transaction(async query => {
                await query(`DELETE FROM ${media} WHERE live=0 AND changed_at<$1`, [now - 86400000]);
                const [row] = await query(`SELECT coalesce(sum(size),0) AS bytes FROM ${media} WHERE live=0 AND owner=$1`, [owner]);
                if (Number(row.bytes) + body.length > 160 * 1024 * 1024)
                    throw Object.assign(new Error('Publish or discard some pending uploads first.'), { status: 413 });
                await query(`INSERT INTO ${media} (id,type,size,body,owner,changed_at) VALUES ($1,$2,$3,$4,$5,$6)`, [id, type, body.length, body, owner, now]);
            });
        },
        async mediaInfo(id) {
            const [item] = await use(`SELECT type,size FROM ${media} WHERE id=$1 AND live=1`, [id]);
            return item;
        },
        async mediaBytes(id, offset, size) {
            const [item] = await use(`SELECT ${slice} AS body FROM ${media} WHERE id=$1 AND live=1`, [id, offset + 1, size]);
            return item?.body;
        },
        async publish(revision, values, refs, owner, now) {
            return transaction(async query => {
                const [session] = await query(`UPDATE ${sessions} SET expires_at=expires_at
                    WHERE slot=1 AND token=$1 AND expires_at>$2 RETURNING slot`, [owner, now]);
                if (!session) throw Object.assign(new Error('Sign in again.'), { status: 401 });
                const [row] = await query(`UPDATE ${content} SET revision=revision+1, entries=$2
                    WHERE slot=1 AND revision=$1 RETURNING revision`, [revision, JSON.stringify(values)]);
                if (!row) throw Object.assign(new Error('Published content changed. Reload the editor before publishing.'), { status: 409 });
                const candidates = await query(`SELECT id,type,live FROM ${media} WHERE live=1 OR owner=$1`, [owner]);
                const byId = new Map(candidates.map(item => [item.id,item]));
                for (const [id, type] of refs) {
                    if (!byId.get(id)?.type.startsWith(type))
                        throw Object.assign(new Error('An uploaded file is missing or has the wrong type.'), { status: 400 });
                }
                for (const item of candidates) {
                    if (refs.has(item.id) && !item.live)
                        await query(`UPDATE ${media} SET live=1,owner=NULL,changed_at=$2 WHERE id=$1`, [item.id, now]);
                    else if (item.live && !refs.has(item.id))
                        await query(`UPDATE ${media} SET live=0,changed_at=$2 WHERE id=$1`, [item.id, now]);
                }
                return row.revision;
            });
        }
    };
}
