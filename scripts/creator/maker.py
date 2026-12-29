#!/usr/bin/env python3
"""The courier between a Halyard job and the folder the `social-media` skill works in. docs/CREATOR.md.

  maker.py start --site URL --job ID DIR    (token on stdin)  download everything, then report in the background
  maker.py finish DIR                       send what is left, check that it arrived, and close the job
  maker.py check DIR                        "go on" or "stop", to run between steps

Standard library only. The token opens this one job and is kept outside DIR, so it is never saved with the work.
"""
import argparse, io, json, mimetypes, os, pathlib, re, subprocess, sys, tarfile, time, urllib.error, urllib.request

LIMIT = 48 * 1024 * 1024  # what the storage takes in one file
SKIP = {'tmp', 'node_modules', '__pycache__', '.git'}
EVERY = 8


class Closed(Exception):
    pass


def http(method, url, body=None, headers=None, tries=5):
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, method=method, headers=headers or {}), timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            said = e.read().decode('utf8', 'replace')[:600]
            if e.code == 401:
                raise Closed(said)
            if e.code < 500 and e.code != 429:
                raise SystemExit(f'{method} answered {e.code}: {said}')
            wrong = f'{e.code}: {said}'
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            wrong = str(e)
        if n + 1 < tries:
            time.sleep(2 ** n)
    raise SystemExit(f'Halyard could not be reached: {wrong}')


class Job:
    def __init__(self, folder):
        self.dir = pathlib.Path(folder).resolve()
        self.keep = self.dir.with_name(self.dir.name + '.courier.json')
        self.me = json.loads(self.keep.read_text()) if self.keep.exists() else {}

    def remember(self, **new):
        self.me.update(new)
        fd = os.open(self.keep, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w') as f:
            json.dump(self.me, f)

    def api(self, body=None):
        head = {'authorization': 'Bearer ' + self.me['token'], 'content-type': 'application/json', 'user-agent': 'halyard-maker/1'}
        return json.loads(http('POST' if body else 'GET', f"{self.me['site']}/api/creator/jobs/{self.me['job']}", json.dumps(body).encode() if body else None, head))

    def read(self, name):
        """A file the skill may be writing this very moment: half a file is no file yet."""
        try:
            return json.loads((self.dir / name).read_text())
        except (OSError, ValueError):
            return None

    def send(self, paths):
        """Uploads new or changed files."""
        seen = self.me.setdefault('sent', {})
        new = [p for p in paths if (self.dir / p).is_file() and seen.get(p) != stamp(self.dir / p)]
        for i in range(0, len(new), 40):
            part = new[i:i + 40]
            links = self.api({'do': 'uploads', 'paths': part})
            if links.get('stop'):
                raise Closed('this job was called off')
            for p, url in links['urls'].items():
                f = self.dir / p
                if f.stat().st_size > LIMIT:
                    raise SystemExit(f'{p} is {f.stat().st_size // 1048576} MB. The most is {LIMIT // 1048576} MB, so make it smaller.')
                was = stamp(f)
                http('PUT', url, f.read_bytes(), {'content-type': mimetypes.guess_type(p)[0] or 'application/octet-stream', 'x-upsert': 'true'})
                seen[p] = was
        self.remember()

    def pictures(self):
        found = [p for p in (self.dir / 'pictures').glob('*') if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp', '.mp4') and re.fullmatch(r'\w[\w .-]*', p.name)]
        return ['pictures/' + p.name for p in sorted(found, key=lambda p: (p.stat().st_mtime, p.name))][-80:]

    def pack(self):
        """The folder as it is, so an answer or a change can go on from here. Leaves out what can be made again."""
        def want(t):
            parts = pathlib.PurePosixPath(t.name).parts
            return None if SKIP & set(parts) or not (t.isdir() or t.isfile()) or t.name == 'work.tgz' else t
        out = self.dir / 'work.tgz'
        with tarfile.open(out, 'w:gz') as z:
            for p in sorted(self.dir.iterdir()):
                z.add(p, p.name, filter=want)
        if out.stat().st_size > LIMIT:
            out.unlink()
            print('The folder is too big to keep, so a later change starts from the script and the plan. Put big files in tmp/.', file=sys.stderr)
            return False
        self.send(['work.tgz'])
        return True

    def report(self, work=False):
        pics = self.pictures()
        self.send(pics)
        body = {'do': 'report', 'pictures': pics}
        for key, name in (('status', 'status.json'), ('plan', 'plan.json'), ('look', 'look.json')):
            if (it := self.read(name)) is not None:
                body[key] = it
        if work:
            body['hasWork'] = True
        elif body.get('status', {}).get('state') in ('done', 'question', 'failed'):
            # Those end the session's turn, so they are sent by `finish`, with the folder.
            body.pop('status')
        return not self.api(body).get('stop')


def stamp(f):
    s = f.stat()
    return [s.st_size, s.st_mtime_ns]


def get(url, to):
    to.parent.mkdir(parents=True, exist_ok=True)
    to.write_bytes(http('GET', url))


def unpack(raw, to):
    to.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(raw)) as z:
        z.extractall(to, filter='data')


def start(a):
    job = Job(a.dir)
    job.dir.mkdir(parents=True, exist_ok=True)
    job.remember(site=a.site.rstrip('/'), job=a.job, token=sys.stdin.read().strip(), sent={})
    got = job.api()
    if got['state'] == 'stopped':
        raise SystemExit('stop: this job was called off')
    if got['work']:
        # A question goes on in the same folder. A change starts a new one, with the version before it beside it.
        unpack(http('GET', got['work']), job.dir if got['resume'] else job.dir.with_name(got['from']))
        for old in ('status.json', 'answer.json', 'stop'):
            (job.dir / old).unlink(missing_ok=True)
    if got['kit']:
        unpack(http('GET', got['kit']), job.dir.with_name('kits') / got['request']['app'])
    for f in got['files']:
        if f['url']:
            get(f['url'], job.dir / f['path'])
        else:
            print(f"missing: {f['path']} could not be found, so say so instead of guessing", file=sys.stderr)
    (job.dir / 'request.json').write_text(json.dumps(got['request'], indent=2, ensure_ascii=False))
    if got['answer']:
        (job.dir / 'answer.json').write_text(json.dumps(got['answer'], ensure_ascii=False))
    job.report()
    log = open(job.keep.with_suffix('.log'), 'a')
    subprocess.Popen([sys.executable, os.path.abspath(__file__), 'watch', str(job.dir)], stdout=log, stderr=log, stdin=subprocess.DEVNULL, start_new_session=True)
    print(f"ready: {job.dir}\nresume: {'yes' if got['resume'] else 'no'}\nbefore: {job.dir.with_name(got['from']) if got['work'] and not got['resume'] else 'none'}\nexport HALYARD_KITS={job.dir.with_name('kits')}{'' if got['kit'] else '   (no kit for this app)'}")


def watch(a):
    """Tells the site what is new, and at least every few minutes that this is still alive."""
    job, last, told = Job(a.dir), None, 0.0
    while job.keep.exists() and not Job(a.dir).me.get('closed'):
        now = [[n, stamp(job.dir / n)] for n in ('status.json', 'plan.json', 'look.json', *job.pictures()) if (job.dir / n).is_file()]
        if now != last or time.time() - told > 240:
            try:
                if not job.report():
                    return (job.dir / 'stop').write_text('called off')
            except Closed:
                return (job.dir / 'stop').write_text('closed')
            except SystemExit as e:
                print(e, flush=True)
            last, told = now, time.time()
        time.sleep(EVERY)


def finish(a):
    job = Job(a.dir)
    status = job.read('status.json') or {}
    state = status.get('state')
    if state not in ('done', 'question', 'failed'):
        raise SystemExit('status.json must say done, question or failed before the job can be closed.')
    if state == 'done':
        result = job.read('result.json')
        if not result:
            raise SystemExit('There is no result.json to send.')
        if (review := job.read('review.json')) is not None:
            result['review'] = review
        job.report()
        job.send(sorted({p for f in result.get('files', []) for p in [f.get('path'), f.get('cover'), *f.get('slides', [])] if p} | ({result['review']['beside']} if (result.get('review') or {}).get('beside') else set())))
        saved = not job.api({'do': 'finish', 'result': result, 'hasWork': job.pack()}).get('stop')
    else:
        saved = job.report(work=job.pack())
    job.remember(closed=True, token='')
    print({'done': 'sent: the finished piece is on the site', 'question': 'sent: the question is on the site. End here. The answer starts a new session.', 'failed': 'sent: the site shows what went wrong'}[state] if saved else 'stop: this job was called off')


def check(a):
    print('stop' if (pathlib.Path(a.dir) / 'stop').exists() else 'go on')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(required=True)
    for name, do in (('start', start), ('watch', watch), ('finish', finish), ('check', check)):
        q = s.add_parser(name)
        q.set_defaults(do=do)
        q.add_argument('dir')
        if name == 'start':
            q.add_argument('--site', required=True)
            q.add_argument('--job', required=True)
    a = p.parse_args()
    try:
        a.do(a)
    except Closed as e:
        raise SystemExit(f'stop: {e}')


if __name__ == '__main__':
    main()
