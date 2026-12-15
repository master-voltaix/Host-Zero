"""Build the offline game with its optional, private audio pack."""
from base64 import b64encode
from pathlib import Path
import re
import json
import sys

root = Path(__file__).resolve().parents[1]


def uri(path, mime):
    return "data:" + mime + ";base64," + b64encode(path.read_bytes()).decode()


css = (root / "style.css").read_text(encoding="utf-8")
for path in (root / "fonts").glob("*.ttf"):
    css = css.replace("fonts/" + path.name, uri(path, "font/ttf"))
sprites = {path.stem: uri(path, "image/png") for path in (root / "assets").glob("*.png")}
license_text = (root / "fonts/OFL.txt").read_text(encoding="utf-8")
html = (root / "index.html").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" [^>]+>', lambda _: '<style>' + css + '</style>', html)
html = html.replace("</head>", "<!--" + license_text + "--><script>window.embeddedArt=" +
                    json.dumps(sprites) + ";</script></head>")
pack = root / "host-audio.js"
if pack.is_file():
    html = html.replace("</head>", "<script>" + pack.read_text(encoding="utf-8") + "</script></head>")
else:
    print("No host-audio.js found. The exported game will be silent.")
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: "<script>" +
              (root / m[1]).read_text(encoding="utf-8") + "</script>", html)
Path(sys.argv[1] if len(sys.argv)>1 else root / "Host-Zero.html").write_text(html, encoding="utf-8")
