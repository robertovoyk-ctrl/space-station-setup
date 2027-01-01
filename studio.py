#!/usr/bin/env python3
"""studio.py - the eyes and the camera of this setup. Needs Python 3.8+ and Google Chrome, nothing else.
(ffmpeg is needed only for the last command, `video`.)

  python3 studio.py ref                       cut reference/ref.mp4 into shots, save its key frames
  python3 studio.py shot 2.5 9 [--crop x,y,w,h]     save frames of YOUR scene at these seconds
  python3 studio.py compare 2.5 9 [--crop x,y,w,h]  your frame under the reference frame + numbers
  python3 studio.py sheet [--n 20]            the whole film on one page
  python3 studio.py motion 4 6                look for flicker and jerks between two moments
  python3 studio.py stats                     load time, errors, triangles, draw calls
  python3 studio.py video out/film.mp4 [--ss 2] [--from 0 --to 20]   render the finished film
  python3 studio.py view                      open the scene in your browser, drag to look around
Common: --scene scene   (folder that holds main.js)     --crop uses 0..1 numbers
"""
import argparse, base64, http.server, json, os, shutil, socket, socketserver, struct, subprocess, sys, tempfile, threading, time, urllib.request, webbrowser
ROOT = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(ROOT, 'out')
SINK = {}

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.mp4': 'video/mp4'}
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(s):   # video files are served in pieces, otherwise Chrome cannot seek in them
        p = s.translate_path(s.path); r = s.headers.get('Range')
        if not (r and os.path.isfile(p)): return super().do_GET()
        n = os.path.getsize(p); a, _, b = r.split('=')[1].partition('-'); a, b = (int(a), int(b or n - 1)) if a else (n - int(b), n - 1); b = min(b, n - 1)
        s.send_response(206); s.send_header('Content-Type', s.guess_type(p)); s.send_header('Accept-Ranges', 'bytes'); s.send_header('Content-Range', 'bytes %d-%d/%d' % (a, b, n)); s.send_header('Content-Length', str(b - a + 1)); s.end_headers()
        with open(p, 'rb') as f:
            f.seek(a); left = b - a + 1
            while left > 0:
                d = f.read(min(left, 1 << 18)); left -= len(d)
                if not d: break
                s.wfile.write(d)
    def do_POST(s):
        data = s.rfile.read(int(s.headers['Content-Length'])); f = SINK.get(s.path)
        if f: f(data)
        s.send_response(200 if f else 404); s.send_header('Content-Length', '0'); s.end_headers()

def serve(port=0):
    class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        def handle_error(s, *a): pass   # a closed tab is not an error
    srv = S(('127.0.0.1', port), Handler); threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv.server_address[1]

def find_chrome():
    c = [os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', shutil.which('google-chrome'), shutil.which('google-chrome-stable'), shutil.which('chromium'), shutil.which('chrome'),
         os.path.expandvars(r'%ProgramFiles%\Google\Chrome\Application\chrome.exe'), os.path.expandvars(r'%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe'), os.path.expandvars(r'%LocalAppData%\Google\Chrome\Application\chrome.exe')]
    for p in c:
        if p and os.path.exists(p): return p
    sys.exit('Google Chrome not found. Install it, or set CHROME=/path/to/chrome')

LOCK = os.path.join(tempfile.gettempdir(), 'studio_py.lock')
def alive(pid):
    if os.name == 'nt': return True   # no safe check there; the age test below is used
    try: os.kill(pid, 0); return True
    except PermissionError: return True
    except OSError: return False
def lock():   # one hidden Chrome at a time, so that two scenes never fight for the graphics card
    while True:
        try: f = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.write(f, str(os.getpid()).encode()); os.close(f); return
        except FileExistsError:
            try: pid = int(open(LOCK).read() or 0); old = time.time() - os.path.getmtime(LOCK)
            except Exception: pid, old = 0, 0
            if (pid and not alive(pid)) or (not pid and old > 5) or (os.name == 'nt' and old > 1800):
                try: os.remove(LOCK)
                except OSError: pass
            time.sleep(.3)

class Browser:
    """A hidden Chrome, driven over its debugging socket."""
    def __init__(s, w=1280, h=720):
        s.dir = tempfile.mkdtemp(prefix='studio_'); s.logs = []; s.n = 0
        s.p = subprocess.Popen([find_chrome(), '--headless=new', '--user-data-dir=' + s.dir, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars', '--force-device-scale-factor=1', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--window-size=%d,%d' % (w, h), 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        f = os.path.join(s.dir, 'DevToolsActivePort'); t = time.time()
        while not (os.path.exists(f) and open(f).read().strip()):
            if time.time() - t > 40: s.close(); sys.exit('Chrome did not start')
            time.sleep(.1)
        port = int(open(f).read().split()[0]); t = time.time()
        while True:
            pages = [x for x in json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port)) if x['type'] == 'page']
            if pages: break
            if time.time() - t > 20: s.close(); sys.exit('Chrome opened no page')
            time.sleep(.1)
        path = '/' + pages[0]['webSocketDebuggerUrl'].split('/', 3)[3]
        s.s = socket.create_connection(('127.0.0.1', port)); key = base64.b64encode(os.urandom(16)).decode()
        s.s.sendall(('GET %s HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n' % (path, port, key)).encode())
        s.b = b''
        while b'\r\n\r\n' not in s.b: s.b += s.s.recv(4096)
        s.b = s.b.split(b'\r\n\r\n', 1)[1]
        for m in ('Runtime.enable', 'Log.enable', 'Page.enable'): s.call(m)
    def _need(s, n):
        while len(s.b) < n:
            d = s.s.recv(1 << 18)
            if not d: raise ConnectionError('Chrome closed')
            s.b += d
        r, s.b = s.b[:n], s.b[n:]; return r
    def _recv(s):
        msg = b''
        while True:
            a, b = s._need(2); n = b & 127
            if n == 126: n = struct.unpack('>H', s._need(2))[0]
            elif n == 127: n = struct.unpack('>Q', s._need(8))[0]
            d = s._need(n)
            if a & 15 in (0, 1, 2): msg += d
            if a & 15 == 8: raise ConnectionError('Chrome closed')
            if a & 128 and a & 15 in (0, 1, 2): return json.loads(msg)
    def call(s, method, timeout=600, **params):
        s.n += 1; me = s.n; d = json.dumps(dict(id=me, method=method, params=params)).encode(); k = os.urandom(4); n = len(d)
        head = bytes([129]) + (bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack('>H', n) if n < 65536 else bytes([255]) + struct.pack('>Q', n))
        s.s.settimeout(timeout); s.s.sendall(head + k + bytes(c ^ k[i & 3] for i, c in enumerate(d)))
        while True:
            m = s._recv()
            if m.get('id') == me: return m
            q = m.get('params', {})
            if m.get('method') == 'Runtime.exceptionThrown': e = q['exceptionDetails']; s.logs.append('ERROR ' + (e.get('exception', {}).get('description') or e.get('text', '?'))[:900])
            elif m.get('method') == 'Runtime.consoleAPICalled' and q['type'] in ('error', 'warning', 'log'): s.logs.append(q['type'] + ' ' + ' '.join(str(a.get('value', a.get('description', ''))) for a in q['args'])[:900])
            elif m.get('method') == 'Log.entryAdded' and q['entry']['level'] == 'error' and 'favicon' not in q['entry'].get('url', ''): s.logs.append('ERROR ' + q['entry']['text'][:300] + ' ' + q['entry'].get('url', ''))
    def js(s, code, timeout=600):
        r = s.call('Runtime.evaluate', timeout, expression=code, awaitPromise=True, returnByValue=True).get('result', {})
        if 'exceptionDetails' in r: raise RuntimeError((r['exceptionDetails'].get('exception', {}).get('description') or r['exceptionDetails'].get('text'))[:1500])
        return r.get('result', {}).get('value')
    def open(s, url, ready, limit=180):
        s.call('Page.navigate', url=url); t = time.time()
        while time.time() - t < limit:
            time.sleep(.2); v = s.js('window.STUDIO_ERROR || !!(%s)' % ready)
            if v is True: return time.time() - t
            if not v and any(l.startswith('ERROR') for l in s.logs) and time.time() - t > 3: s.report(); sys.exit('The page has an error, see above')
            if v: s.report(); sys.exit('Your scene failed to start:\n' + v)
        s.report(); sys.exit('Page was not ready after %ds' % limit)
    def report(s):
        seen = []
        for l in s.logs:
            if l not in seen: seen.append(l)
        for l in seen[:25]: print('  [page]', l)
    def close(s):
        try: s.p.terminate(); s.p.wait(10)
        except Exception: s.p.kill()
        shutil.rmtree(s.dir, ignore_errors=True)

def save(name, dataurl):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name); open(p, 'wb').write(base64.b64decode(dataurl.split(',', 1)[1])); print(os.path.relpath(p, ROOT)); return p
def crop(a): return json.dumps([float(x) for x in a.crop.split(',')] if a.crop else [0, 0, 1, 1])
def tag(a): return ('_crop' + a.crop.replace('.', '').replace(',', '-')) if a.crop else ''

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('cmd'); ap.add_argument('args', nargs='*')
    ap.add_argument('--scene', default='scene'); ap.add_argument('--crop'); ap.add_argument('--n', type=int, default=20); ap.add_argument('--ss', type=float, default=2); ap.add_argument('--from', dest='a', type=float, default=0); ap.add_argument('--to', dest='b', type=float)
    a = ap.parse_args(); port = serve(8123 if a.cmd == 'view' else 0); base = 'http://127.0.0.1:%d/' % port
    if a.cmd == 'view':
        u = base + 'index.html?scene=%s&play=1' % a.scene; print(u, '\nCtrl+C to stop'); webbrowser.open(u)
        while True: time.sleep(1)
    if a.cmd in ('ref', 'compare') and not os.path.exists(os.path.join(ROOT, 'reference', 'ref.mp4')): sys.exit('Put your reference video at reference/ref.mp4 first')
    lock(); br = None
    try:
        br = Browser()
        if a.cmd == 'ref':
            br.open(base + 'tools/reference.html', 'window.REF && REF.ready'); info = br.js('REF.shots()'); json.dump(info, open(os.path.join(ROOT, 'reference', 'shots.json'), 'w'), indent=1)
            print('%dx%d, %.2f s, %d shots' % (info['width'], info['height'], info['duration'], len(info['shots'])))
            for i, q in enumerate(info['shots']):
                print('shot %d: %.2f - %.2f s' % (i + 1, q['from'], q['to']))
                for k, t in zip(('start', 'mid', 'end'), q['frames']): save('ref_shot%d_%s_%.2fs.jpg' % (i + 1, k, t), br.js('REF.frame(%f,[0,0,1,1])' % t))
            save('ref_sheet.jpg', br.js('REF.sheet(%d)' % a.n)); return
        big = a.cmd == 'video'; url = base + 'index.html?scene=%s&ss=%s' % (a.scene, a.ss if big else 1); took = br.open(url, 'window.STUDIO && STUDIO.ready')
        if a.cmd == 'shot':
            for t in map(float, a.args): save('shot_%.2fs%s.png' % (t, tag(a)), br.js('STUDIO.grab(%f,%s)' % (t, crop(a))))
        elif a.cmd == 'compare':
            for t in map(float, a.args):
                r = br.js('STUDIO.compare(%f,%s)' % (t, crop(a))); save('cmp_%.2fs%s.jpg' % (t, tag(a)), r['image'])
                print('   %-12s %9s %9s' % ('', 'reference', 'yours')); [print('   %-12s %9.3f %9.3f' % (k, x, y)) for k, x, y in r['stats']]
        elif a.cmd == 'sheet': save('sheet.jpg', br.js('STUDIO.sheet(%d)' % a.n))
        elif a.cmd == 'motion':
            r = br.js('STUDIO.motion(%f,%f)' % tuple(map(float, a.args))); print('change per frame: mean %.3f, max %.3f at %.2fs; biggest jump between two neighbours %.3f at %.2fs' % (r['mean'], r['max'], r['maxAt'], r['jump'], r['jumpAt'])); print('A cut shows up as one big jump. Any other jump is a jerk or a flicker: look at it.')
        elif a.cmd == 'stats': print('ready in %.1f s' % took, br.js('STUDIO.stats()'))
        elif a.cmd == 'video':
            ff = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or sys.exit('ffmpeg not found (install it or set FFMPEG=/path)'); out = os.path.abspath(a.args[0]); os.makedirs(os.path.dirname(out), exist_ok=True)
            fps = 60; end = min(a.b or 1e9, br.js('STUDIO.duration')); n0, n1 = int(round(a.a * fps)), int(round(end * fps)); t0 = time.time()
            enc = subprocess.Popen([ff, '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
            SINK['/frame'] = enc.stdin.write
            for i in range(n0, n1):
                br.js('STUDIO.send(%f)' % (i / fps))
                if (i - n0) % 60 == 59: print('%d/%d frames, %.0f s' % (i - n0 + 1, n1 - n0, time.time() - t0), flush=True)
            enc.stdin.close(); print('ffmpeg exit', enc.wait(), os.path.relpath(out, ROOT))
        else: print(__doc__)
    finally:
        if br: br.report(); br.close()
        os.remove(LOCK)
if __name__ == '__main__': main()
