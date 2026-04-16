#!/usr/bin/env python3
"""Mirror show cover images from nugs CDN into ./images/shows/.

Idempotent: skips files that already exist and are non-empty.
"""
import concurrent.futures as cf
import json
import os
import re
import sys
import urllib.request

CDN = "https://assets-01.nugscdn.net/livedownloads"
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(ROOT, "images", "shows")


def load_containers():
    with open(os.path.join(ROOT, "everything.json")) as f:
        raw = f.read()
    m = re.match(r"^[a-zA-Z_0-9]+\((.*)\)\s*;?\s*$", raw.strip(), re.DOTALL)
    data = json.loads(m.group(1) if m else raw)
    return data["Response"]["containers"]


def image_paths():
    paths = set()
    for c in load_containers():
        if c.get("containerTypeStr") != "Show":
            continue
        if c.get("coverImage") and "_FAL" in c["coverImage"]:
            continue
        p = (c.get("img") or {}).get("url") or ""
        if p:
            paths.add(p)
    return sorted(paths)


def fetch(path):
    basename = os.path.basename(path)
    dest = os.path.join(OUT_DIR, basename)
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return ("skip", basename)
    url = f"{CDN}{path}?w=300"
    req = urllib.request.Request(url, headers={"User-Agent": "bmfs-mirror/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read()
    except Exception as e:
        return ("fail", f"{basename}: {e}")
    tmp = dest + ".tmp"
    with open(tmp, "wb") as f:
        f.write(body)
    os.replace(tmp, dest)
    return ("ok", basename)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    paths = image_paths()
    print(f"targets: {len(paths)}")
    ok = skip = fail = 0
    failures = []
    with cf.ThreadPoolExecutor(max_workers=16) as ex:
        for status, info in ex.map(fetch, paths):
            if status == "ok":
                ok += 1
            elif status == "skip":
                skip += 1
            else:
                fail += 1
                failures.append(info)
    print(f"downloaded: {ok}  skipped: {skip}  failed: {fail}")
    for f in failures[:20]:
        print("  !", f)
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
