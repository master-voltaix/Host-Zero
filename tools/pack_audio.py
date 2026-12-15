"""Bundle licensed source recordings privately for the local and portable builds."""
import argparse
import base64
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCES = json.loads((ROOT / "tools/sources.json").read_text(encoding="utf-8"))


def package(source):
    key, entry = source
    path = args.directory / entry["filename"]
    audio = {}
    if "artist" in entry:
        # Keep the stereo mix and its dynamics. Leave headroom before MP3 encoding.
        data = subprocess.check_output([
            "ffmpeg", "-v", "error", "-i", str(path), "-vn", "-map_metadata", "-1",
            "-filter:a", "volume=-4dB", "-ar", "44100", "-b:a", "160k", "-f", "mp3", "-"
        ])
        audio.update(title=entry["title"], artist=entry["artist"])
    elif "start" in entry:
        # One clean transient per soldier, with a short natural decay.
        data = subprocess.check_output([
            "ffmpeg", "-v", "error", "-ss", str(entry["start"]), "-i", str(path),
            "-t", "0.61", "-vn", "-map_metadata", "-1", "-filter:a",
            "highpass=f=115,afade=t=out:st=0.29:d=0.31", "-b:a", "192k", "-f", "mp3", "-"
        ])
    else:
        data = path.read_bytes()
    audio["data"] = base64.b64encode(data).decode("ascii")
    return key, audio


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Local folder with the licensed ES_*.mp3 downloads")
    args = parser.parse_args()
    missing = [s["filename"] for s in SOURCES.values() if not (args.directory / s["filename"]).is_file()]
    if missing:
        parser.error("Missing original recordings:\n" + "\n".join(missing))
    with ThreadPoolExecutor(3) as pool:
        bank = dict(pool.map(package, SOURCES.items()))
    target = ROOT / "host-audio.js"
    target.write_text("window.hostAudio=" + json.dumps(bank, ensure_ascii=True) + ";\n", encoding="utf-8")
    print(f"{len(bank)} recordings packed for local use ({target.stat().st_size:,} bytes)")
