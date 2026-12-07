# Retro-Tool

Ein Retrospektiven-Tool für Teams, das ohne Backend auskommt. Alle Teilnehmenden verbinden sich direkt per Peer-to-Peer (WebRTC) und synchronisieren den Raumzustand mit Yjs. Den Verbindungsaufbau vermittelt [Trystero](https://github.com/dmotz/trystero) über öffentliche Nostr-Relays. Einen eigenen Server braucht das Tool nicht.

## Ablauf

Die Moderation klickt durch fünf Schritte, alle sehen denselben:

1. **Lobby:** Spalten, Timer und Schritte einstellen, Maßnahmen der letzten Retro importieren.
2. **Stimmungsbild:** jede Person gibt eine Zahl von 1 bis 5, die Moderation deckt das Ergebnis auf.
3. **Rückblick:** was ist von den Maßnahmen der letzten Retro offen, erledigt oder verworfen.
4. **Retro:** ein Board mit „Lief gut“, „Lief schlecht“ und „Besser machen“, daneben die neuen Maßnahmen. Die Moderation kann die Karten jederzeit verdecken und wieder aufdecken. Verdeckt sieht jede Person nur ihre eigenen Karten, von den anderen weder Text noch Namen.
5. **Abschluss:** Zusammenfassung, ROTI und Export.

Stimmungsbild und Rückblick lassen sich in der Lobby abschalten. Für Stimmungsbild und Retro gibt es einen optionalen Timer.

## Wichtig zur Datenhaltung

Die Daten liegen ausschließlich in den Browsern der Teilnehmenden. Es gibt keinen Server, der Retros speichert. Der Export (Markdown oder JSON) im Abschluss ist die einzige dauerhafte Kopie. Die JSON-Datei kann in der nächsten Retro in der Lobby importiert werden, damit offene Maßnahmen im Rückblick auftauchen.

## Lokal starten

```bash
npm install
npm start           # Entwicklungsserver auf http://localhost:4200
```

Zum Ausprobieren mit mehreren Personen einen zweiten Browser oder ein Inkognito-Fenster nehmen. Ein zweiter Tab im selben Browser übernimmt sonst die Identität der Moderation.

## Verbindungsaufbau

Die Browser finden sich über öffentliche Nostr-Relays, danach läuft alles direkt per WebRTC. Über die Relays gehen nur die Verbindungsdaten, verschlüsselt mit dem Raumpasswort. Die Relays sehen IP-Adressen und eine gehashte Raum-ID, aber keine Inhalte. Fallen sie aus, finden sich neue Peers nicht mehr; bestehende Verbindungen laufen weiter.

Kommt in manchen Netzen keine direkte Verbindung zustande, lässt sich in `src/app/core/trystero-link.ts` ein TURN-Server über `turnConfig` eintragen.

## Build und Deployment

```bash
npm run build
```

Das Ergebnis in `dist/` besteht aus statischen Dateien und kann bei jedem Static-Hosting liegen. WebRTC braucht HTTPS (außer auf `localhost`).

Jeder Push auf `main` baut die App mit `.github/workflows/pages.yml` und veröffentlicht sie auf GitHub Pages. Dafür muss im Repo unter Settings → Pages als Source „GitHub Actions“ gewählt sein.

## Vertrauensmodell

- Die Seite fragt beim ersten Öffnen nach dem Passwort `retro` (`src/app/core/site-gate.ts`). Die Sperre läuft nur im Browser: Wer den Code liest, kommt auch ohne Passwort hinein.
- Rollen (Moderation) und verdeckte Karten sind reine Oberflächenfunktionen. Wer den Raum technisch manipuliert, kann sie umgehen.
- Das Raumpasswort steht im URL-Fragment (`#room=…&key=…`). Es wird nicht an Server gesendet. Wer den Link hat, kann mitmachen.
- Anonyme Retros entfernen Autorennamen aus dem Export, schützen aber nicht vor Teilnehmenden, die den Datenverkehr selbst auslesen.

## Tests

```bash
npm test
```
