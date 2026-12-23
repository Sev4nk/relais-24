"""Depuis ce dossier, lancer python render.py [squat bridge ...] après node prepare.mjs."""

import base64
import http.server
from pathlib import Path
import subprocess
import sys
import threading
from playwright.sync_api import sync_playwright


class Preview(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path != '/':
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html')
        self.end_headers()
        self.wfile.write(b'<!doctype html><meta charset="utf-8"><body><script type="module" src="view.js"></script>')

    def log_message(self, *args):
        pass


def render(page, key):
    destination = Path('../../assets/movements') / key
    destination.parent.mkdir(exist_ok=True, parents=True)
    still = {'slide': .245, 'shift': .255, 'grip': .32, 'rider': .52, 'bandPull': .35}.get(key, .5)

    def frame(t, jpeg=False):
        data = page.evaluate('([k,t,q])=>draw(k,t,1152,undefined,q)', [key, t, jpeg])
        return base64.b64decode(data)

    command = ['ffmpeg', '-loglevel', 'error', '-y']
    scale = 'scale=768:512:flags=lanczos'
    subprocess.run(command + ['-i', '-', '-frames:v', '1', '-vf', scale, '-q:v', '93',
                   destination.with_suffix('.webp')], input=frame(still), check=True)
    count = 24 * (8 if key in ['shift', 'slide', 'rider', 'side'] else 4)
    video = command + ['-f', 'image2pipe', '-framerate', '24', '-i', '-', '-vf',
                       scale + ',format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'medium',
                       '-crf', '16', '-movflags', '+faststart', destination.with_suffix('.mp4')]
    with subprocess.Popen(video, stdin=subprocess.PIPE) as encoder:
        for i in range(count):
            encoder.stdin.write(frame(i / count, True))
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(key)
    print(key, count, flush=True)


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Preview) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.on('pageerror', lambda e: print(e, file=sys.stderr))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function('window.ready')
    keys = page.evaluate('window.keys')
    for key in sys.argv[1:] or keys:
        if key not in keys:
            raise ValueError(key)
        render(page, key)
    browser.close()
    server.shutdown()
