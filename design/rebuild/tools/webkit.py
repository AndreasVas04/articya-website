# The page in WebKit, the engine Safari is made of, on Linux: what no Chromium shows (22 Dec 2026: two photographs blank).
# It is not an iPhone: no Safari bars, no touch, software drawing, so nothing it says of speed counts.
#
#   apt-get install webkit2gtk-driver gir1.2-webkit2-4.1 python3-gi xvfb          (WebKitGTK 2.52 on Ubuntu 24.04)
#   export LIBGL_ALWAYS_SOFTWARE=1 GDK_BACKEND=x11 WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1
#   xvfb-run -a -s "-screen 0 393x734x24" /usr/bin/python3 webkit.py 393 734 out '<steps>' 'http://127.0.0.1:4599/v2/?dpr=1&svh=711'
#
# steps, a JSON list, one after another: {"wait": "<js that comes true>", "for": s}, {"js": "<code>"} (its value is printed),
# {"shot": "name"} (out-name.png), each with "then": ms before the next. The page's console is printed too.
import sys, json, time, gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1'); gi.require_version('Gdk', '3.0')
from gi.repository import Gtk, Gdk, WebKit2, GLib
W, H, out, steps, url = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], json.loads(sys.argv[4]), sys.argv[5]
win = Gtk.Window(type=Gtk.WindowType.POPUP); win.set_default_size(W, H); win.move(0, 0)
ctx = WebKit2.WebContext.new_ephemeral(); view = WebKit2.WebView.new_with_context(ctx)
s = view.get_settings(); s.set_enable_webgl(True); s.set_enable_write_console_messages_to_stdout(True); s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS); s.set_enable_developer_extras(True)
win.add(view); win.show_all(); loop = GLib.MainLoop(); t0 = time.time()
def log(*a): print(f'{time.time()-t0:7.2f}', *a, flush=True)
def js(code, cb):
    def done(v, r):
        try: cb(v.evaluate_javascript_finish(r).to_string())
        except Exception as e: cb('ERR ' + str(e))
    view.evaluate_javascript(code, -1, None, None, None, done)
def shot(name):
    w = win.get_window(); p = Gdk.pixbuf_get_from_window(w, 0, 0, W, H); p.savev(f'{out}-{name}.png', 'png', [], []); log('shot', name)
def run(i):
    if i >= len(steps): loop.quit(); return False
    st = steps[i]; nxt = lambda *a: GLib.timeout_add(int(st.get('then', 300)), run, i + 1)
    if 'wait' in st:
        lim = time.time() + st.get('for', 120)
        def poll():
            def got(v):
                if v == 'true': log('ok   ', st['wait'][:90]); nxt()
                elif time.time() > lim: log('GAVE UP', st['wait'][:90], v); nxt()
                else: GLib.timeout_add(150, poll)
            js('String(!!(' + st['wait'] + '))', got); return False
        poll()
    elif 'js' in st: js(st['js'], lambda v: (log('js   ', v[:1500]), nxt()))
    elif 'shot' in st: shot(st['shot']); nxt()
    else: nxt()
    return False
view.connect('load-changed', lambda v, e: (log('load', e.value_nick), GLib.timeout_add(300, run, 0)) if e == WebKit2.LoadEvent.FINISHED else None)
view.connect('web-process-terminated', lambda v, r: (log('PROCESS GONE', r.value_nick), loop.quit()))
view.load_uri(url); GLib.timeout_add_seconds(400, loop.quit); loop.run()
