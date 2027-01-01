"""The helper on the drawing PC. Started for one job over a remote line: python helper.py --line   (the line closes = off, but a job that is
being drawn is finished first: the Wi-Fi drops now and then, the next line then finds the result)

Every few seconds it looks whether order.json in this public repo has a new order. If so, it draws it with frames.py and puts the result
into the folder `out` beside the repo. That folder can only be READ, and only from this PC itself (port 8377), so
through the line. Orders come only through the repo, and there only a fixed list of steps is possible. It uploads nothing."""
import functools, hashlib, http.server, json, os, pathlib, re, shutil, subprocess, sys, threading, time

REPO = pathlib.Path(__file__).resolve().parents[1]
OUT, PORT, LOOK_EVERY = REPO.parent / "out", int(os.environ.get("HP_PORT", 8377)), float(os.environ.get("HP_EVERY", 5))
os.environ["PATH"] = str(REPO.parent / "bin") + os.pathsep + os.environ["PATH"]   # ffmpeg lies there
QUIET = getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0)
FFMPEG = ["ffmpeg", "-y", "-v", "error", "-threads", "4"]
IDLE, HEARD = float(os.environ.get("HP_IDLE", 300)), [time.time()]   # after this many seconds without a question or a job it ends by itself
STATUS = {"alive": 0, "id": "", "state": "waiting", "note": "", "progress": "", "files": {}}


LOCK = threading.Lock()


def tell(**news):
    with LOCK:
        STATUS.update(news, alive=time.time())
        new = OUT / "status.new"; new.write_text(json.dumps(STATUS), encoding="utf8")
        for _ in range(20):
            try:
                return new.replace(OUT / "status.json")
            except PermissionError:   # somebody is reading it this very moment
                time.sleep(0.05)


def git(*a):
    return subprocess.run(["git", "-C", str(REPO), *a], capture_output=True, text=True, timeout=120)


def update():
    """Fetches the newest version of the repo. True if there is one."""
    r = git("ls-remote", "origin", "refs/heads/main")
    if r.returncode or not r.stdout or r.stdout.split()[0] == git("rev-parse", "HEAD").stdout.strip():
        return False
    return not git("fetch", "-q", "--depth", "1", "origin", "main").returncode and not git("reset", "-q", "--hard", "FETCH_HEAD").returncode


def read_order():
    """The order in the repo, or None if it is not a proper one."""
    try:
        o = json.loads((REPO / "order.json").read_text(encoding="utf8"))
        ok = (re.fullmatch(r"\d{8}-\d{6}-[a-z]+", o["id"]) and o["step"] in ("look", "thumb", "test", "render") and re.fullmatch(r"[a-z0-9_][a-z0-9_.-]*", o["episode"])
              and (REPO / "episodes" / o["episode"]).is_dir() and len(o["times"]) <= 40 and all(isinstance(t, (int, float)) for t in o["times"]) and isinstance(o["words"], list))
        return o if ok else None
    except (OSError, ValueError, KeyError, TypeError):
        return None


def sh(cmd, note=""):
    """Runs one step with low priority, passes its progress on, returns what it printed."""
    p = subprocess.Popen([str(c) for c in cmd], cwd=REPO, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace",
                         creationflags=QUIET, env={**os.environ, "DRAW_ON": os.environ.get("DRAW_ON", "card"), "PYTHONUTF8": "1"})
    lines = []
    for line in p.stdout:
        lines.append(line.rstrip())
        if line.startswith("progress "):
            tell(progress="{} of {} pictures".format(*line.split()[1:3])); print("  " + STATUS["progress"], flush=True)
        elif line.startswith("card ") and json.loads(line[5:])["watt"]:
            tell(note=(STATUS["note"] + " card, highest: {load} percent, {temp} degrees, {watt} watts.".format(**json.loads(line[5:]))).strip())
    if p.wait():
        raise RuntimeError("\n".join(lines)[-1500:] or f"{cmd[1]} failed")
    return "\n".join(l for l in lines if not l.startswith(("progress ", "card ")))


def draw(o, d):
    py, ep = [sys.executable, "-X", "utf8"], o["episode"]
    frames = [*py, "tools/frames.py"]
    if o["step"] == "look":
        (d / "info.json").write_text(sh([*frames, "info", ep]).splitlines()[-1], encoding="utf8")
        sh([*frames, "stills", ep, d / "stills", *o["times"]]); sh([*py, "tools/sheet.py", d / "stills"])
    elif o["step"] == "thumb":
        sh([*frames, "thumb", ep, d / "Thumbnail.jpg", o["times"][0], json.dumps(o["words"])])
    elif o["step"] == "test":
        text = sh([*frames, "part", ep, 5, 10, d / "test.mp4", 60]); tell(note=(text.splitlines()[-1] + ". " + STATUS["note"]).strip())
    else:
        text = sh([*frames, "part", ep, 0, 1, d / "silent.mp4"]); tell(progress="joining picture and sound")
        sh([*FFMPEG, "-i", d / "silent.mp4", "-i", f"episodes/{ep}/mix.flac", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart", d / "film.mp4"])
        (d / "silent.mp4").unlink()
        (d / "report.json").write_text(sh([*py, "tools/measure.py", d / "film.mp4"]).splitlines()[-1], encoding="utf8")
        tell(note=(text.splitlines()[-1] + ". " + STATUS["note"]).strip())


def work(o):
    d = OUT / o["id"]
    for old in sorted(p for p in OUT.iterdir() if p.is_dir() and re.fullmatch(r"\d{8}-\d{6}-[a-z]+", p.name))[:-4]:
        shutil.rmtree(old, ignore_errors=True)   # only its own old results, the newest four stay
    shutil.rmtree(d, ignore_errors=True); d.mkdir()
    print(time.strftime("%H:%M"), o["step"], o["episode"], flush=True)
    tell(id=o["id"], state="drawing", note="", progress="", files={})
    stop = threading.Event()
    def pulse():
        while not stop.wait(5):
            tell()
    threading.Thread(target=pulse, daemon=True).start()
    try:
        draw(o, d)
        files = {p.relative_to(d).as_posix(): [p.stat().st_size, hashlib.sha256(p.read_bytes()).hexdigest()] for p in sorted(d.rglob("*")) if p.is_file()}
        news = {"state": "done", "files": files, "progress": ""}
    except Exception as e:   # whatever it is, the other PC has to hear about it
        news = {"state": "failed", "note": str(e)[-1500:], "progress": ""}
    stop.set(); time.sleep(0.1); tell(**news); print("  " + news["state"], STATUS["note"], flush=True)


class ReadOnly(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): HEARD[0] = time.time(); super().do_GET()
    def list_directory(self, path): self.send_error(404)
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False   # on Windows two helpers could else share the port
    def handle_error(self, *a): pass


def drawing():
    try:
        s = json.loads((OUT / "status.json").read_text(encoding="utf8"))
        return s["state"] == "drawing" and time.time() - s["alive"] < 60
    except (OSError, ValueError):
        return True   # it is being written this very moment


def main():
    OUT.mkdir(exist_ok=True)
    try:
        server = Server(("127.0.0.1", PORT), functools.partial(ReadOnly, directory=str(OUT)))
    except OSError:
        print("A helper is already running in another window."); sys.exit(7)
    try:
        STATUS.update(json.loads((OUT / "status.json").read_text(encoding="utf8")))
    except (OSError, ValueError):
        STATUS["id"] = (read_order() or {"id": ""})["id"]   # first start: an order from before is not for this PC
    if STATUS["state"] == "drawing":   # never go on by itself, the PC may have switched off because of it
        tell(state="failed", note="the PC or the helper went off while drawing", progress="")
    threading.Thread(target=server.serve_forever, daemon=True).start()   # only now, nobody may read the old state
    own = pathlib.Path(__file__).read_bytes()
    print("Hundred Pieces helper is waiting for film jobs. It ends when the line closes.", flush=True)
    while True:
        try:
            update()
            if pathlib.Path(__file__).read_bytes() != own:
                return   # a new version of the helper: the watcher below starts it
            o = read_order()
            if o and o["id"] > STATUS["id"]:
                work(o); HEARD[0] = time.time(); continue
            tell()
            if time.time() - HEARD[0] > IDLE:   # after a Wi-Fi break this PC never learns that the line is gone (seen 2027-01-01)
                sys.exit(9)
        except (OSError, subprocess.TimeoutExpired) as e:
            print("  no connection or disk problem, trying again:", str(e)[:120], flush=True)
        time.sleep(LOOK_EVERY)


if __name__ == "__main__":
    if sys.argv[1:] == ["--work"]:
        main()
    elif sys.argv[1:] == ["--line"]:
        now = []
        OUT.mkdir(exist_ok=True); log = open(OUT / "helper.log", "a", encoding="utf8")   # never into the line: writing into a broken one stops the film
        def off():
            """Waits for the end of the line and of the job, then ends the helper with everything it started."""
            while sys.stdin.buffer.read(1):
                pass
            while now and now[0].poll() is None and drawing():
                time.sleep(1)
            if now:
                subprocess.run(["taskkill", "/PID", str(now[0].pid), "/T", "/F"], capture_output=True, stdin=subprocess.DEVNULL)
            os._exit(0)
        threading.Thread(target=off, daemon=True).start()
        while True:
            now[:] = [subprocess.Popen([sys.executable, "-X", "utf8", __file__, "--work"], stdin=subprocess.DEVNULL, stdout=log, stderr=log)]
            if now[0].wait() == 9:
                os._exit(0)
            time.sleep(1)   # a new version, or the helper of a broken line still draws (7): take over when it is done
    else:
        sys.exit(__doc__)
