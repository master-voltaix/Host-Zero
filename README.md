# HOST ZERO

Eine Stadt mit 25 Sektoren, ein Hauptquartier und ein endloser Ansturm. Auf der 12 × 12 km großen Karte kannst du mit Trupps Depots einnehmen, Nester räumen und dein Gebiet ausbauen.

![Host Zero im Browser](screenshot.png)

## Lokal spielen

Entpacke das ZIP-Archiv und öffne unter Windows **Start.cmd**. Mit Python 3 öffnet sich die lokale Adresse [http://127.0.0.1:8765/](http://127.0.0.1:8765/) im Browser. Der Server lauscht ausschließlich auf diesem Computer. Lass das Fenster während des Spielens geöffnet. Strg+C beendet den Server. Unter macOS oder Linux startet `python3 start.py` denselben Server.

Ohne Python kannst du **index.html** direkt im entpackten Ordner öffnen. Die separat erhältliche Einzeldatei **Host-Zero.html** enthält auch alle Grafiken und Schriften. Diese Version läuft ohne Server. Es gibt keine externen Bibliotheken oder Medienabrufe.

Die Steuerung ist auf den PC mit Maus und Tastatur ausgelegt. Der erste Klick oder Tastendruck aktiviert den Ton. Das Lautsprechersymbol öffnet getrennte Regler für Musik, Effekte und Atmosphäre.

## Dein erster Einsatz

1. **Gebiet erweitern.** Der türkise Kreis markiert Bauland. Wähle den Außenposten und platziere ihn am Rand oder bis zu 220 m jenseits der Grenze. Die Kreise dürfen überlappen. Das Gebiet wird nur einmal gezählt.
2. **Trupp befehligen.** Wähle die Einheit beim HQ und klicke auf ein goldenes Depot. Der Marsch beginnt mit dem Ansturm. Bleibt ein Trupp drei Sekunden im Umkreis von 115 m, erhältst du 105 Schrott, Forschung, laufendes Einkommen und 165 m Bauland rund um das Depot. Auch der Anschluss ans Gebiet des HQ oder eines Außenpostens sichert das Depot.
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

Die Stadt wird aus vorgerenderten Blender-Modellen und prozeduralen Texturen aufgebaut. Ruinen, Fahrzeuge und Vegetation dienen der Orientierung. Einheiten bewegen sich frei über diese Kulisse. Spielerbauten beeinflussen die Kämpfe. Die angezeigte Fläche ist eine Näherung in einem Raster von 20 m. Der Soundtrack und 27 Effekte entstehen mit Web Audio.

- `node tests/campaign.cjs` prüft unter anderem Baugrenzen, Stromversorgung, Eroberung, Speichern und Eskalation über Runde zehn hinaus.
- `python3 tools/portable.py` erstellt die Einzeldatei Host-Zero.html.
- `blender -b -t 4 -P tools/models.py` und `blender -b -t 4 -P tools/scenery.py` rendern die enthaltenen Sprites neu. Erstellt mit Blender 4.3.
- Die Schriften Barlow und Barlow Condensed stehen unter der [SIL Open Font License](fonts/OFL.txt).
