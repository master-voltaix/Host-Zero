# HOST ZERO

Eine Stadt mit 25 Sektoren, ein Hauptquartier und ein endloser Ansturm. Auf der 12 × 12 km großen Karte kannst du mit Trupps Depots einnehmen, Nester räumen und dein Gebiet ausbauen.

![Host Zero im Browser](screenshot.png)

## Lokal spielen

Entpacke das ZIP-Archiv und öffne unter Windows **Start.cmd**. Mit Python 3 öffnet sich die lokale Adresse [http://127.0.0.1:8765/](http://127.0.0.1:8765/) im Browser. Der Server lauscht ausschließlich auf diesem Computer. Lass das Fenster während des Spielens geöffnet. Strg+C beendet den Server. Unter macOS oder Linux startet `python3 start.py` denselben Server.

Ohne Python kannst du **index.html** direkt im entpackten Ordner öffnen. Die separat erhältliche Einzeldatei **Host-Zero-Front.html** enthält Grafiken, Schriften und das lokale Soundpaket. Diese Version läuft ohne Server. Es gibt keine externen Bibliotheken oder Medienabrufe.

Die Steuerung ist auf den PC mit Maus und Tastatur ausgelegt. Der erste Klick oder Tastendruck aktiviert den Ton. Über das Lautsprechersymbol kannst du Titel wechseln und die Lautstärke für Musik, Effekte, Atmosphäre und englischen Truppfunk getrennt einstellen. Die Einstellungen bleiben im Browser gespeichert.

## Musik und Geräusche

Das private Soundpaket enthält 50 Geräuschclips und vier Musiktitel von Epidemic Sound. In der Bauphase laufen „Spiral“ von Luba Hilman und „In Circles“ von Blue Saga. Beim Ansturm wechseln sich „Deadlock“ von Lennon Hutton und „Elegance in Chaos“ von Hampus Naeselius ab. Wind, Feuer, Schritte und die Horde bilden die Umgebung. Die Kameraposition beeinflusst Richtung und Lautstärke der Geräusche.

Jeder Soldat feuert einmal pro Salve. Vier separat geschnittene Einzelschüsse aus der Aufnahme „AK47, Single Shots“ sind den vier Positionen fest zugeordnet. Mörser und Einschlag, Barrikade und Außenposten haben jeweils eigene Geräusche.

Das öffentliche Repository enthält nur den Player und die [Liste der Aufnahmen](tools/sources.json). Ohne das lokale Paket bleibt das Spiel stumm. Im privaten ZIP liegt die Datei `host-audio.js` bereits neben `index.html`. Um das Paket aus eigenen lizenzierten MP3-Downloads neu zu erstellen, installiere FFmpeg und führe im Projektordner folgende Befehle aus.

```sh
python3 tools/pack_audio.py /pfad/zu/den/aufnahmen
python3 tools/portable.py Host-Zero-Front.html
```

Prüfe vor der Weitergabe oder Veröffentlichung die [Lizenz für Spiele](https://www.epidemicsound.com/game-development/). Die Rechte an den Aufnahmen verbleiben bei den jeweiligen Rechteinhabern.

## Dein erster Einsatz

1. **Gebiet erweitern.** Der türkise Kreis markiert Bauland. Wähle den Außenposten und platziere ihn am Rand oder bis zu 220 m jenseits der Grenze. Die Kreise dürfen überlappen. Das Gebiet wird nur einmal gezählt.
2. **Trupp befehligen.** Wähle Alpha beim HQ oder unter **Trupps** und klicke auf ein goldenes Depot. **Halten** bricht einen Marsch ab. Die vier Anzeigen unter dem Truppnamen leuchten pro Schuss einzeln auf. Die Gruppe teilt sich ihre Trefferpunkte. Der Marsch beginnt mit dem Ansturm. Bleibt ein Trupp drei Sekunden im Umkreis von 115 m, erhältst du 105 Schrott, Forschung, laufendes Einkommen und 165 m Bauland rund um das Depot. Auch der Anschluss ans Gebiet des HQ oder eines Außenpostens sichert das Depot.
3. **Ausbauen.** Generatoren liefern Strom. Verwerter neben gesicherten Depots bringen doppelten Ertrag. Werkstätten reparieren und liefern Munition. Klicke eine Anlage an, um sie aufzuwerten, zu reparieren oder zu verwerten. Bei Verlust einer Verbindung können Anlagen ausfallen.
4. **Ansturm starten.** Alle 50 Sekunden wird der Gegnerstrom stärker. Du erhältst eine Expansion, 65 Schrott, 75 Munition und einen Forschungspunkt. Jede fünfte Runde erscheint ein Titan. Rote Nester lassen sich durch Trupps räumen und bringen zusätzliche Expansionen.
5. **Durchhalten.** Bauen, Forschen und Bewegen bleiben während des Ansturms möglich. Die Simulation pausiert, wenn du ein Menü öffnest oder den Tab verlässt. Das Spiel endet beim Verlust des HQ.

| Eingabe | Aktion |
|---|---|
| WASD oder Ziehen | Karte verschieben |
| Mausrad | Am Mauszeiger zoomen |
| M | Gesamtkarte umschalten |
| Klick auf die Gesamtkarte oder Minikarte | Ort ansteuern |
| Pos1 | Zum HQ springen |
| 1 bis 0 und T | Bauoption wählen |
| Umschalt + Klick | Mehrfach platzieren |
| R | Vorschau spiegeln |
| Klick auf Trupp, dann auf Gelände | Marschbefehl geben |
| Esc | Auswahl abbrechen |
| Leertaste | Pause oder Fortsetzen |
| H | Hilfe |

## Spielstand und Technik

Der aktuelle Einsatz wird bei Bauaktionen und alle fünf Simulationssekunden im lokalen Browserspeicher gesichert. Andere Browser, Adressen und lokale Dateien können eigene Speicherbereiche haben. Die alte Bezirkskampagne bleibt unter ihrem bisherigen Schlüssel gespeichert und ist mit der neuen Welt nicht kompatibel.

Die Stadt wird aus vorgerenderten Blender-Modellen und prozeduralen Texturen aufgebaut. Ruinen, Fahrzeuge und Vegetation dienen der Orientierung. Einheiten bewegen sich frei über diese Kulisse. Spielerbauten beeinflussen die Kämpfe. Die angezeigte Fläche ist eine Näherung in einem Raster von 20 m.

- `node tests/campaign.cjs` prüft unter anderem Baugrenzen, Stromversorgung, Eroberung, Speichern und Eskalation über Runde zehn hinaus.
- `python3 tests/audio.py` prüft das lokale Soundpaket mit Playwright und Chromium. Für den Test der Einzeldatei gib ihren Pfad als Argument an.
- `python3 tools/portable.py` erstellt die Einzeldatei Host-Zero.html.
- `blender -b -t 4 -P tools/actors.py` erstellt die Bewegungsphasen von Trupps und Infizierten sowie die Geschützansichten. Für die Bildbögen wird ImageMagick benötigt.
- `blender -b -t 4 -P tools/models.py` und `blender -b -t 4 -P tools/scenery.py` rendern die enthaltenen Sprites neu. Erstellt mit Blender 4.3.
- Die Schriften Barlow und Barlow Condensed stehen unter der [SIL Open Font License](fonts/OFL.txt).
