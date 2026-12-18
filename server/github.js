import { readFile } from 'node:fs/promises';
import { validateContent } from './content.js';

// This service is scoped to the original repository and its Pages source branch.
export const ownerRepo = 'efhatio9008/modern-era-plus-website';
export const branch = 'main';
export const contentPath = 'data/published-content.js';
const prefix = 'window.MEP_PUBLISHED_CONTENT = ';
const hashPattern = /^[0-9a-f]{40}$/;
const fail = (status,message) => Object.assign(new Error(message),{status});

export function encodePublished(state) {
    return prefix + JSON.stringify({revision:state.revision,values:state.values})
        .replace(/</g,'\\u003c').replace(/>/g,'\\u003e')
        .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029') + ';\n';
}

export function decodePublished(source) {
    try {
        const text = source.trim();
        if (!text.startsWith(prefix) || !text.endsWith(';')) throw new Error();
        const state = JSON.parse(text.slice(prefix.length,-1));
        if (!Number.isSafeInteger(state.revision) || state.revision < 0) throw new Error();
        const result = validateContent(state.values);
        return {revision:state.revision,values:result.values,refs:result.refs};
    } catch { throw fail(502,'Published GitHub content is invalid. Contact the website maintainer before editing.'); }
}

export function createGithubClient(token, fetcher=globalThis.fetch) {
    if (!token || /\s/.test(token)) throw new Error('Set MEP_GITHUB_TOKEN in the server environment.');
    const root = 'https://api.github.com/repos/' + ownerRepo;
    const request = async (path, method='GET', body, raw=false) => {
        let response;
        try {
            response = await fetcher(root+path,{
                method, redirect:'error', signal:AbortSignal.timeout(method==='GET'?20000:120000),
                headers:{
                    'Authorization':'Bearer '+token,
                    'Accept':raw?'application/vnd.github.raw+json':'application/vnd.github+json',
                    'X-GitHub-Api-Version':'2022-11-28',
                    'User-Agent':'Modern-Era-Plus-Admin-2.11',
                    ...(body===undefined?{}:{'Content-Type':'application/json'})
                },
                ...(body===undefined?{}:{body:JSON.stringify(body)})
            });
        } catch {
            throw fail(503,method==='PATCH'?'The GitHub publish confirmation was interrupted. Reload the editor to check the latest commit before trying again.':'GitHub is temporarily unreachable. Try again later.');
        }
        if (!response.ok) {
            if (response.status===401) throw fail(503,'GitHub token is invalid or expired. Ask the owner to update MEP_GITHUB_TOKEN on Render.');
            if (response.status===403 || response.status===429) {
                if (response.headers.get('x-ratelimit-remaining')==='0' || response.status===429)
                    throw fail(503,'GitHub API rate limit reached. Please wait before trying again.');
                throw fail(503,'GitHub denied this operation. Check token permissions and main branch protection.');
            }
            if (response.status===404) throw fail(503,'GitHub repository, branch or publication file not accessible. Check token access and the V2.11 installation.');
            if (response.status===409 || response.status===422)
                throw fail(409,'GitHub rejected the update. Reload the editor and check branch protection, file size and the latest commit.');
            throw fail(502,'GitHub could not complete the request. Check the latest commit before retrying.');
        }
        try { return raw?await response.text():await response.json(); }
        catch { throw fail(502,'GitHub returned an unreadable response. Check the latest commit before retrying.'); }
    };
    const getHead = async () => {
        const ref = await request('/git/ref/heads/'+branch);
        const sha = ref.object?.sha;
        if (!hashPattern.test(sha)) throw fail(502,'Invalid branch response from GitHub.');
        return sha;
    };
    const snapshot = async () => {
        const baseCommit = await getHead();
        const source = await request('/contents/'+contentPath+'?ref='+baseCommit,'GET',undefined,true);
        return {...decodePublished(source),baseCommit};
    };
    const publish = async (previous, next, staged, assertSession=()=>{}) => {
        // Build against precisely the commit the editor loaded. No force push.
        if (await getHead()!==previous.baseCommit) throw fail(409,'GitHub changed since the editor was loaded. Sign out and sign in again before publishing.');
        if (previous.revision>=Number.MAX_SAFE_INTEGER) throw fail(409,'Publication revision limit reached.');
        const base = await request('/git/commits/'+previous.baseCommit);
        if (!hashPattern.test(base.tree?.sha)) throw fail(502,'Invalid GitHub tree.');
        const state = {revision:previous.revision+1,values:next.values};
        const tree = [{path:contentPath,mode:'100644',type:'blob',content:encodePublished(state)}];
        for (const [path,expectedType] of next.refs) {
            if (previous.refs.has(path)) continue;
            const item = staged.get(path);
            if (!item || !item.type.startsWith(expectedType)) throw fail(400,'A new file is missing or invalid. Upload it again before publishing.');
            assertSession();
            const bytes = await readFile(item.file);
            const blob = await request('/git/blobs','POST',{content:bytes.toString('base64'),encoding:'base64'});
            if (!hashPattern.test(blob.sha)) throw fail(502,'GitHub returned an invalid uploaded file.');
            tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
        }
        for (const path of previous.refs.keys()) {
            if (!next.refs.has(path)) tree.push({path,mode:'100644',type:'blob',sha:null});
        }
        assertSession();
        const made = await request('/git/trees','POST',{base_tree:base.tree.sha,tree});
        if (!hashPattern.test(made.sha)) throw fail(502,'GitHub returned an invalid tree.');
        const commit = await request('/git/commits','POST',{
            message:'Admin: publish website content (revision '+state.revision+')',
            tree:made.sha,parents:[previous.baseCommit]
        });
        if (!hashPattern.test(commit.sha)) throw fail(502,'GitHub returned an invalid commit.');
        assertSession();
        if (await getHead()!==previous.baseCommit) throw fail(409,'GitHub changed during publishing. Reload the editor; no existing branch update was overwritten.');
        assertSession();
        // A concurrent update after the preceding check is still rejected by force:false.
        const updated = await request('/git/refs/heads/'+branch,'PATCH',{sha:commit.sha,force:false});
        if (updated.object?.sha!==commit.sha) throw fail(502,'Publish confirmation is uncertain. Reload the editor and check the latest commit.');
        return {...state,refs:next.refs,baseCommit:commit.sha};
    };
    return {snapshot,publish};
}
