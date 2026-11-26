# Retro-Tool

Ein Retrospektiven-Tool für Teams, das ohne Backend auskommt. Alle Teilnehmenden verbinden sich direkt per Peer-to-Peer (WebRTC) und synchronisieren den Raumzustand mit Yjs. Ein schlanker Signaling-Server vermittelt nur den Verbindungsaufbau und sieht keine Inhalte.

## Wichtig zur Datenhaltung

Die Daten liegen ausschließlich in den Browsern der Teilnehmenden. Es gibt keinen Server, der Retros speichert. Der Export (Markdown oder JSON) im Abschluss ist die einzige dauerhafte Kopie. Die JSON-Datei kann in der nächsten Retro in der Lobby importiert werden, damit offene Maßnahmen im Rückblick auftauchen.

## Lokal starten

```bash
npm install
npm run signaling   # Signaling-Server auf Port 4444
npm start           # Entwicklungsserver auf http://localhost:4200
```

## Signaling-URL konfigurieren

Die URL(s) des Signaling-Servers stehen im Meta-Tag `<meta name="retro-signaling">` in `src/index.html`. Mehrere URLs werden durch Kommas getrennt. Ohne Eintrag wird `ws://localhost:4444` verwendet.

```html
<meta name="retro-signaling" content="wss://signaling.example.com,wss://backup.example.com" />
```

## Build und Deployment

```bash
npm run build
```

Das Ergebnis in `dist/` besteht aus statischen Dateien und kann bei jedem Static-Hosting liegen. Zusätzlich muss ein erreichbarer Signaling-Server laufen (`y-webrtc-signaling`, hinter TLS als `wss://`, wenn die App über HTTPS ausgeliefert wird).

## Vertrauensmodell

- Rollen (Moderation) und verdeckte Karten sind reine Oberflächenfunktionen. Wer den Raum technisch manipuliert, kann sie umgehen.
- Das Raumpasswort steht im URL-Fragment (`#room=…&key=…`). Es wird nicht an Server gesendet, wer den Link hat, kann mitmachen.
- Anonyme Retros entfernen Autorennamen aus dem Export, schützen aber nicht vor Teilnehmenden, die den Datenverkehr selbst auslesen.

## Tests

```bash
npm test
```
