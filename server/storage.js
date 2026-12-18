import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { extensionFor } from './content.js';

const fail = (status,message) => Object.assign(new Error(message),{status});
const maxBytes=160*1024*1024;

// One short-lived admin session per running Render instance. Nothing secret or
// unpublished is committed. Published content lives in GitHub, never here.
export async function openStorage() {
    const dir=await mkdtemp(join(tmpdir(),'mep-admin-'));
    let session=null;
    const staged=new Map(), committed=new Map();
    const remove = item => rm(item.file,{force:true}).catch(()=>{});
    async function sweep(now=Date.now()) {
        if (session && session.until<=now) session=null;
        for (const [path,item] of staged) {
            if (item.owner!==session?.owner) {staged.delete(path);await remove(item);}
        }
        for (const [path,item] of committed) {
            if(item.until<=now){committed.delete(path);await remove(item);}
        }
    }
    const timer=setInterval(()=>sweep().catch(()=>{}),60000);timer.unref();
    function authorized(owner,now=Date.now()) {
        return Boolean(session && session.owner===owner && session.until>now);
    }
    return {
        async claim(owner,now,until) {
            await sweep(now);
            if(session) return false;
            session={owner,until};return true;
        },
        renew(owner,now,until) {
            if(!authorized(owner,now))return false;
            session.until=until;return true;
        },
        assert(owner) {
            if(!authorized(owner))throw fail(401,'Session expired. Sign in again.');
        },
        async logout(owner) {
            if(session?.owner===owner)session=null;
            await sweep();
        },
        async upload(type,body,owner) {
            this.assert(owner);
            await sweep();
            const existing=[...staged.values(),...committed.values()].reduce((n,x)=>n+x.size,0);
            if(existing+body.length>maxBytes)throw fail(413,'Temporary upload limit reached. Publish or sign out, or wait for the previous publication preview to expire.');
            const name=randomUUID()+'.'+extensionFor[type];
            const path='assets/admin-published/'+name;
            const item={file:join(dir,name),type,size:body.length,owner};
            await writeFile(item.file,body,{flag:'wx',mode:0o600});
            if(!authorized(owner)){await remove(item);throw fail(401,'Session expired. Sign in again.');}
            staged.set(path,item);
            return path;
        },
        files(owner) {
            this.assert(owner);
            return new Map([...staged].filter(([,item])=>item.owner===owner));
        },
        async complete(owner,refs) {
            for(const [path,item] of staged) {
                if(item.owner!==owner)continue;
                staged.delete(path);
                if(refs.has(path))committed.set(path,{...item,until:Date.now()+15*60*1000});
                else await remove(item);
            }
            for(const [path,item] of committed) {
                if(!refs.has(path)){committed.delete(path);await remove(item);}
            }
        },
        publishedFile(path) {return committed.get(path);},
        async close() {clearInterval(timer);await rm(dir,{recursive:true,force:true});}
    };
}
