"""
Optional LOCAL-only migration of already-published V2.10 content from Render.
Run before updating the old service, inside the extracted V2.11 update folder.
No GitHub writes. The generated files are the files you upload with this update.
"""
import json
import re
import shutil
import tempfile
import urllib.request
import urllib.error
from pathlib import Path
from getpass import getpass

BASE = "https://modern-era-plus-website.onrender.com"
ROOT = Path(__file__).resolve().parent
DEST = ROOT / "data" / "published-content.js"
PREFIX = "window.MEP_PUBLISHED_CONTENT = "
UUID_RE = re.compile(r"^/media/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$")
TYPES = {"image/jpeg": ("jpg",8), "image/png": ("png",8), "image/webp": ("webp",8),
         "application/pdf": ("pdf",15), "video/mp4": ("mp4",64)}
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36"
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None
opener = urllib.request.build_opener(NoRedirect())

def request(path, method="GET", token=None, body=None):
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if body is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(body).encode()
    return opener.open(urllib.request.Request(BASE+path, data=body, method=method, headers=headers), timeout=180)

def api(path, method="GET", token=None, body=None):
    with request("/api/admin/"+path, method, token, body) as response:
        data = response.read(4*1024*1024)
        return json.loads(data)

def valid_content(ctype, body):
    if ctype=="image/jpeg": return body.startswith(b"\xff\xd8\xff")
    if ctype=="image/png": return body.startswith(b"\x89PNG\r\n\x1a\n")
    if ctype=="image/webp": return body[:4]==b"RIFF" and body[8:12]==b"WEBP"
    if ctype=="application/pdf": return body.startswith(b"%PDF-")
    if ctype=="video/mp4": return body[4:8]==b"ftyp"
    return False

def migrate():
    initial = DEST.read_text(encoding="utf-8").strip()
    if not initial.startswith(PREFIX) or not initial.endswith(";"):
        raise RuntimeError("Cannot identify the V2.11 publication file.")
    state = json.loads(initial[len(PREFIX):-1])
    if state != {"revision":0,"values":{}}:
        raise RuntimeError("The publication file is not empty. Do not overwrite existing V2.11 content.")
    print("Use this only BEFORE replacing V2.10 on Render. Sign out of the old editor first.")
    if input("Type MIGRATE to continue: ").strip()!="MIGRATE":
        return
    token=None
    try:
        login=api("login","POST",body={"username":input("Admin username: ").strip(),"password":getpass("Admin password: ")})
        token=login["token"]
        content=api("content",token=token)
        values=content["values"]
        if not isinstance(values,dict) or not isinstance(content["revision"],int):
            raise RuntimeError("Unexpected old publication data.")
        with tempfile.TemporaryDirectory(prefix="mep-v210-") as tmp:
            files={}
            for value in values.values():
                if not isinstance(value,list): continue
                for item in value:
                    url=item["url"]
                    match=UUID_RE.fullmatch(url)
                    if not match:
                        if url.startswith("/media/"):
                            raise RuntimeError("Invalid old media URL.")
                        continue
                    if url not in files:
                        # Public V2.10 files are fetched without login credentials.
                        with request(url) as res:
                            typ=res.headers.get_content_type()
                            if typ not in TYPES: raise RuntimeError("Unsupported media format.")
                            ext,limit=TYPES[typ]
                            body=res.read(limit*1024*1024+1)
                            if len(body)>limit*1024*1024 or not valid_content(typ,body):
                                raise RuntimeError("An old media file is invalid or too large.")
                        target=match.group(1)+"."+ext
                        (Path(tmp)/target).write_bytes(body)
                        files[url]="assets/admin-published/"+target
                        print("Backed up:",target)
                    item["url"]=files[url]
            destmedia=ROOT/"assets"/"admin-published"
            for new in files.values():
                target=ROOT/new
                if target.exists(): raise RuntimeError("A migration target already exists.")
            if files: destmedia.mkdir(parents=True,exist_ok=True)
            for new in files.values(): shutil.copyfile(Path(tmp)/Path(new).name,ROOT/new)
            state={"revision":content["revision"],"values":values}
            encoded=json.dumps(state,ensure_ascii=True,separators=(",",":")).replace("<","\\u003c").replace(">","\\u003e")
            temporary=DEST.with_suffix(".tmp")
            temporary.write_text(PREFIX+encoded+";\n",encoding="utf-8")
            temporary.replace(DEST)
        print("Migration complete. Upload this folder's V2.11 update files, including data and any new assets/admin-published files.")
    finally:
        if token:
            try: api("logout","POST",token)
            except Exception: pass

if __name__=="__main__":
    try: migrate()
    except urllib.error.HTTPError as e:
        raise SystemExit("Migration failed (HTTP %s). Keep the old deployment and resolve the error before upgrading." % e.code)
    except (OSError, ValueError, KeyError, RuntimeError) as e:
        raise SystemExit("Migration failed: %s. Do not upload a partial migration." % e)
