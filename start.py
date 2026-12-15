"""Start the game on this computer only, using the Python standard library."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path
import sys
import webbrowser

root = Path(__file__).resolve().parent
files = {
    "/" + str(path.relative_to(root).as_posix()): path
    for pattern in ("index.html", "*.css", "*.js", "assets/*.png", "fonts/*.ttf")
    for path in root.glob(pattern)
}
files["/"] = files["/index.html"]


class Game(BaseHTTPRequestHandler):
    def do_GET(self):
        path = files.get(self.path.split("?")[0])
        if path is None:
            self.send_error(404)
            return
        data = path.read_bytes()
        self.send_response(200)
        mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        self.send_header("Content-Type", "text/javascript" if path.suffix == ".js" else mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Game) as server:
        url = "http://127.0.0.1:8765/"
        print("Host Zero  |  " + url + "  |  Strg+C zum Beenden.", flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
