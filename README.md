# Gridiron Scouts

Ein Football-Sammelspiel im Retro-Stil für den Browser. Du bist der neue Coach der Kesselküste Underdogs, rekrutierst freie Spieler, trittst gegen andere Coaches an und holst dir Wimpel in den Stadien der Region.

Alle Spieler, Teams, Städte und Logos sind frei erfunden.

## Prototyp (v0.1)

- Karten: Ankerstadt, Route 1, Ahornfeld
- 12 Spieler, 6 Positionstypen (QB, RB, WR, OL, DL, DB) mit Typtabelle
- Rundenkampf mit Spielzügen, Werte-Stufen, Zuständen und Momentum-Leiste (Trickspielzug)
- Rekrutierung über Vertragsangebote, Scouting-Buch, Ersatzbank
- 3 Coaches auf Route 1, Stadion-Boss Coach Bjarne (Ahornfeld Holzfäller)
- Physio-Station, Fanshop, Level 1 bis 15
- Deutsch und Englisch, Spielstand im Browser (localStorage)

Die Grafik ist Platzhalter-Pixel-Art, die im Code erzeugt wird (`src/gfx/textures.ts`). Sie wird später durch KI-generierte Sprites ersetzt.

## Steuerung

| Taste | Aktion |
| --- | --- |
| Pfeiltasten / WASD | Laufen, Menüauswahl |
| Enter / Leertaste / Z | Ansprechen, bestätigen |
| Esc / M | Menü öffnen, zurück |

Menüs lassen sich auch mit der Maus bedienen.

## Entwickeln

```bash
npm install
npm run dev      # Entwicklungsserver
npm run build    # Typprüfung und Build nach dist/
npm run check-maps
```

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `src/data/` | Spieler, Spielzüge, Typtabelle, Karten |
| `src/game/` | Spielstand, Kampflogik, gemeinsame Menüs |
| `src/scenes/` | Phaser-Szenen: Titel, Welt, Kampf, Hud |
| `src/ui/Ui.ts` | Dialogfenster und Menüs |
| `src/i18n.ts` | alle Texte auf Deutsch und Englisch |
