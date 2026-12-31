"""Draws a film with Chrome and ffmpeg: on the graphics card with DRAW_ON=card (kept calm by gentle.py), else on the processor.
  frames.py stills EPISODE OUTDIR 1.5 20 33.2     single pictures
  frames.py part   EPISODE K N OUT.mp4 [LIMIT]    part K of N of the film, without sound (LIMIT = only so many frames, for a speed test)
  frames.py info   EPISODE                        length and every text on screen, as JSON
  frames.py thumb  EPISODE OUT.jpg 27 '[["91 of 100",60,640,170]]'"""
import base64, functools, http.server, json, os, pathlib, subprocess, sys, threading, time
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
from gentle import Card

ROOT, FPS = pathlib.Path(__file__).resolve().parents[1], 30
CARD = os.environ.get("DRAW_ON") == "card"
FLAGS = ["--use-angle=d3d11", "--ignore-gpu-blocklist"] if CARD else ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
CHIP = """() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'no 3D';
  const x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); }"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # the default of 5 can turn Chrome away when it asks for many files at once
    def handle_error(self, *a): pass  # Chrome closing a connection is normal


@contextmanager
def film(episode):
    server = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        if CARD and "nvidia" not in (chip := page.evaluate(CHIP)).lower():
            sys.exit(f"STOPPED: the picture would run on the wrong chip: {chip}")
        for attempt in range(3):  # seen once on 2026-12-30: a file did not load, the next 12 tries were fine
            page.goto(f"http://127.0.0.1:{server.server_port}/kit/page.html?ep={episode}")
            page.wait_for_function("() => window.__error || typeof window.__draw === 'function'", timeout=120000)
            error = page.evaluate("window.__error")
            if not error or "Failed to fetch" not in error:
                break
        if error:
            sys.exit(f"{episode}/film.js: {error}")
        card = Card() if CARD else None
        page.rest = card.wait if card else lambda: None
        try:
            yield page
        finally:
            if card:
                print("card", json.dumps(card.close()), flush=True)
        browser.close()


def picture(page, t):
    url = page.evaluate("t => { window.__draw(t); return document.getElementById('film').toDataURL('image/jpeg', 0.97); }", t)
    return base64.b64decode(url.split(",")[1])


def main(job, episode, *a):
    with film(episode) as page:
        if job == "stills":
            out = pathlib.Path(a[0]); out.mkdir(parents=True, exist_ok=True)
            for t in map(float, a[1:]):
                (out / f"{t:07.2f}.jpg").write_bytes(picture(page, t)); page.rest()
        elif job == "info":
            print(json.dumps({"duration": page.evaluate("window.__duration"), "texts": page.evaluate("[...window.__texts]")}))
        elif job == "thumb":
            url = page.evaluate("([t, l]) => window.__thumb(t, l)", [float(a[1]), json.loads(a[2])])
            pathlib.Path(a[0]).write_bytes(base64.b64decode(url.split(",")[1]))
        elif job == "part":
            k, n, total = int(a[0]), int(a[1]), round(page.evaluate("window.__duration") * FPS)
            todo = range(total * k // n, total * (k + 1) // n)
            if len(a) > 3 and int(a[3]):
                todo = todo[: int(a[3])]
            ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(FPS), "-i", "-",
                "-vf", "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-threads", "4",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", a[2]], stdin=subprocess.PIPE)
            start = time.time()
            for n_done, i in enumerate(todo, 1):
                ff.stdin.write(picture(page, i / FPS)); page.rest()
                if n_done % 30 == 0:
                    print("progress", n_done, len(todo), flush=True)
            ff.stdin.close()
            if ff.wait():
                sys.exit("ffmpeg failed")
            print(f"part {k} of {n}: {len(todo)} frames, {(time.time() - start) / max(1, len(todo)):.2f} s per frame")
        else:
            sys.exit(__doc__)


if __name__ == "__main__":
    main(*sys.argv[1:])
