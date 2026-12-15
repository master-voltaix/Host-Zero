# HOST ZERO

Ein isometrisches Tower-Defense-Spiel für einen Spieler. Halte zehn Wellen lang die Stadt und entscheide, welche der acht Bezirke du retten kannst.

![Die Innenstadt vor der ersten Welle](screenshot.png)

## Spielen

Das Projekt herunterladen, entpacken und `index.html` im Browser öffnen. Sämtliche Grafiken, Schriften und Töne sind lokal enthalten oder werden im Browser erzeugt. Eine Installation ist nicht erforderlich.

Alternativ im Projektordner `python3 -m http.server 3000` starten und [localhost:3000](http://localhost:3000) öffnen. Für zuverlässiges Speichern empfiehlt sich der Start über HTTP. Der Spielstand liegt im lokalen Browserspeicher. Ein Neuladen während eines Angriffs setzt dich vor diese Welle zurück. Andere Geräte, Browser und Webadressen haben eigene Spielstände.

## Erster Einsatz

1. Klicke oben rechts auf die Welle, um Gegner und Ereignis zu prüfen.
2. Wähle unten eine Anlage und klicke auf ein Plusfeld. Ein MG-Nest an der zentralen Kreuzung deckt beide Zugänge ab. Minen und Barrikaden benötigen Straßenfelder.
3. Starte die Welle. Während des Angriffs kannst du bauen, beschädigte Anlagen reparieren und unten rechts Munition kaufen. Ein Klick auf das HQ öffnet die Reparatur.
4. Über die Stadtkarte erreichst du benachbarte Bezirke. Gesicherte Bezirke liefern jede Runde Schrott. Aufgegebene Bezirke gehen samt Anlagen und Versorgung verloren. In geraden Wellen kann ein zweiter Bezirk bedroht sein. Wenn du anderswo kämpfst, fällt er.
5. Die ersten beiden Baupläne schalten Mörser und Drohne frei. Gib Anforderungspunkte in der Forschung für Kampagnenvorteile aus oder archiviere die Baupläne für zukünftige Durchläufe.

| Eingabe | Aktion |
|---|---|
| 1 bis 7 | Anlage wählen |
| Klick oder Antippen | Bauen, Anlage verwalten, HQ reparieren |
| Ziehen | Karte verschieben |
| Mausrad oder + und − | Zoom ändern |
| Leertaste | Pause oder Fortsetzen |
| Esc oder Rechtsklick | Auswahl aufheben |
| H | Spielanleitung |

## Entwicklung

Das Spiel läuft ohne Build-Schritt. `campaign.js` enthält Bezirke, Wegpunkte, Werte und Spielstände. `battle.js` simuliert Gegner, Anlagen, Ereignisse und Belohnungen. `art.js` und `field.js` zeichnen die isometrische Stadt und verarbeiten Eingaben. `ui.js` steuert Menüs und synthetische Sounds.

Der Befehl `node tests/campaign.cjs` im Projektordner prüft die Routen, Rückzüge, Niederlage und einen kompletten Durchlauf mit zehn Wellen. Der Test benötigt keine npm-Pakete.

## Stand

Spielbare erste Fassung. Die Stadtkarte verbindet einzelne Gefechtsfelder. Die Bevölkerung zählt pro gesichertem Bezirk. Evakuierungen einzelner Personen und frei begehbare Gebäude sind nicht simuliert. Die vier besonderen Ereignisse folgen einem Fünf-Wellen-Zyklus. Balance und Grafik können weiter verfeinert werden.

Die Schriften Barlow und Barlow Condensed stammen vom Barlow Project und stehen unter der [SIL Open Font License](fonts/OFL.txt).
