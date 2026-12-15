"""Run with Playwright and Chromium against a local build with the private audio pack."""
import shutil
import sys
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from start import Game, ThreadingHTTPServer, files

if len(sys.argv) > 1:
    files.clear()
    files["/"] = Path(sys.argv[1]).resolve()

with ThreadingHTTPServer(("127.0.0.1", 0), Game) as server, sync_playwright() as pw:
    origin = f"http://127.0.0.1:{server.server_port}/"
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    network = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def check_request(request):
        url = request.url
        if url.startswith(("http:", "https:")) and (not url.startswith(origin) or (len(sys.argv) > 1 and url != origin)):
            network.append(url)

    page.on("request", check_request)
    page.goto(origin)
    wait = page.wait_for_function
    evaluate = page.evaluate
    wait("terrainReady")
    page.click("#go")
    wait("audioReady || audioError")
    assert not evaluate("audioError"), evaluate("audioError")
    wait("currentMusic?.key === 'deadlock' && currentMusic.player.currentTime > .4")
    assert evaluate("lastCue.has('alarm')")
    assert evaluate("[buffers.size, loops.size, songs.size]") == [46, 4, 4]
    assert evaluate("Object.values(sounds).every(([names]) => names.every(n => buffers.has(n)))")
    page.click("#audio")
    # Freeze the simulation in the mixer to test one complete volley.
    played = evaluate("""() => {
        const heard = [];
        const original = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
            for (const [id, sample] of buffers)
                if (sample.buffer === this.buffer) heard.push(id);
            return original.apply(this, args);
        };
        try {
            const team = g.units[1];
            g.zombies = [];
            spawn(7, {x:team.x-100, y:team.y});
            team.cd=0;
            team.member=0;
            for (let i=0; i<26; ++i) {
                g.time+=.04;
                act(team,.04);
            }
            return heard;
        } finally {
            AudioBufferSourceNode.prototype.start = original;
        }
    }""")
    assert played == ["single0","single1","single2","single3"], played
    page.click("#mix-toggle")
    wait("bus.master.gain.value < .001")
    page.click("#mix-toggle")
    wait("bus.master.gain.value > .7")
    evaluate("volume('radio', .24)")
    page.click("#modal .close")
    evaluate("() => {g.time = 199.98; g.round = 4; tick(.04)}")
    wait("currentMusic?.key === 'chaos' && currentMusic.player.currentTime > .4")
    evaluate("() => {hq().hp = 0; tick(.04)}")
    wait("dialog === 'HQ gefallen' && !currentMusic")
    page.click("#modal .primary")
    wait("currentMusic?.key === 'spiral'")
    page.click("#audio")
    page.click(".record button")
    wait("currentMusic?.key === 'circles' && currentMusic.player.currentTime > .4")
    assert evaluate('JSON.parse(localStorage.getItem("hz:mix")).radio === .24')
    assert not errors, errors
    assert not network, network
    browser.close()
    server.shutdown()
    print("All 54 clips loaded offline. Alarm, music, mixer, defeat and restart passed.")
