"""Audit pinned, local creative-tool lab without executing third-party reference repos.

Install HyperFrames separately from committed lock with npm ci --ignore-scripts.
This command NEVER downloads, publishes, modifies a repository, or spends credits.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

HERE = Path(__file__).resolve().parent

def checked_output(*args):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT).strip()

def audit(root, volume, lock):
    root, volume = Path(root).resolve(), Path(volume).resolve()
    report = {"root": str(root), "disk": {}, "hyperframes": {}, "sources": [], "errors": []}
    def check(label, actual, expected):
        if actual != expected:
            report["errors"].append(f"{label}: expected {expected}, got {actual}")
    for label, path in (("system", Path("/")), ("workspace", volume)):
        free = shutil.disk_usage(path).free / 2**30
        report["disk"][label] = round(free, 2)
        if free < lock["minimum_free_gib"][label]:
            report["errors"].append(f"{label}: free space below safeguard")
    base = root / "hyperframes"
    try:
        p = json.loads((base / "node_modules/hyperframes/package.json").read_text())
        h = {"version": p["version"], "license": p["license"],
             "package_lock_sha256": hashlib.sha256((base / "package-lock.json").read_bytes()).hexdigest()}
        for key in h:
            check(f"hyperframes {key}", h[key], lock["hyperframes"][key])
        report["hyperframes"] = h
        proof = json.loads(checked_output("ffprobe", "-v", "error", "-show_entries",
              "format=duration:stream=width,height,nb_frames,r_frame_rate", "-of", "json",
              str(root / "hyperframes-motion-proof.mp4")))
        video = proof["streams"][0]
        e = lock["hyperframes"]["proof"]
        for key, actual in (("width", video["width"]), ("height", video["height"]),
                            ("frames", int(video["nb_frames"])), ("duration_s", float(proof["format"]["duration"]))):
            check(f"proof {key}", actual, e[key])
        check("proof fps", video["r_frame_rate"], f"{e['fps']}/1")
        subprocess.run(["ffmpeg", "-v", "error", "-i", str(root / "hyperframes-motion-proof.mp4"), "-f", "null", "-"], check=True)
        report["hyperframes"]["proof"] = proof
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError, IndexError) as error:
        report["errors"].append(f"HyperFrames verification failed: {error}")
    for item in lock["reference_sources"]:
        d = root / "sources" / item["name"]
        try:
            sha = checked_output("git", "-C", str(d), "rev-parse", "HEAD")
            remote = checked_output("git", "-C", str(d), "remote", "get-url", "origin")
            files = [p.name for p in d.iterdir() if p.name.upper().startswith(("LICENSE", "COPYING"))]
            check(item["name"]+" SHA", sha, item["commit"])
            check(item["name"]+" remote", remote.removesuffix(".git"), "https://github.com/"+item["repository"])
            if not files:
                report["errors"].append(item["name"] + ": no local license file")
            report["sources"].append({"name": item["name"], "commit": sha, "license_files": files,
                                      "lane": item["lane"]})
        except (OSError, subprocess.CalledProcessError) as error:
            report["errors"].append(f"{item['name']}: {error}")
    return report

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root", type=Path, required=True)
    p.add_argument("--volume", type=Path, required=True)
    args = p.parse_args()
    report = audit(args.root, args.volume, json.loads((HERE / "creative_lab_lock.json").read_text()))
    print(json.dumps(report, indent=2))
    return bool(report["errors"])

if __name__ == "__main__":
    raise SystemExit(main())
