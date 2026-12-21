# Grafik

Hier landen die KI-generierten Rohbilder. Das Import-Skript macht daraus die Sprites, die das Spiel lädt.

1. Bild mit dem KI-Tool erzeugen (Stil und Prompts: siehe Grafik-Leitfaden im Projekt).
2. Unter dem passenden Namen in `art/raw/` ablegen, z. B. `art/raw/fighters/4_front.png`.
3. `npm run sprites` ausführen. Das Skript entfernt den einfarbigen Hintergrund, schneidet zu, verkleinert auf Pixelgröße, reduziert die Farben und schreibt `public/sprites/` samt `manifest.json`.
4. Spiel neu laden. Alles, wofür es noch kein Bild gibt, zeichnet das Spiel weiter selbst.

| Ordner | Dateiname | Zielgröße | Inhalt |
| --- | --- | --- | --- |
| `fighters/` | `<nr>_front.png`, `<nr>_back.png` | 64×64 | Spieler im Kampf, von vorn und von hinten |
| `people/` | `<figur>_<down/up/left/right>.png` | 16×16 | Figuren auf der Karte. Figuren: coach, elsbeth, kid, fan, lasse, mira, henrik, bjarne. Fehlt `right`, wird `left` gespiegelt. |
| `tiles/` | `grass`, `path`, `turf`, `tree`, `water`, `flowers`, `fence`, `roof`, `wall`, `door_physio`, `door_shop`, `door_home`, `stadium_wall`, `stadium_gate`, `sign` (.png) | 16×16 | Kacheln. tree, flowers, fence und sign werden freigestellt und auf Gras gelegt. |
| `logos/` | `underdogs.png` und weitere Teamnamen | 64×64 | Logos, `underdogs` erscheint im Titelbild |

Tipp: Bilder mit einfarbigem, hellem Hintergrund (weiß oder hellgrau) lassen sich am saubersten freistellen.
