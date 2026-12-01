# Abstimmung einrichten: fünf Schritte, nur im Browser

Solange in `assets/js/data.js` die Zeile `const VOTE_ENDPOINT="";` leer ist, läuft die Abstimmung im Demo-Modus. Stimmen bleiben dann nur auf dem eigenen Gerät. So verbindest du sie mit einer Google-Tabelle:

1. **Tabelle anlegen.** Auf [sheets.new](https://sheets.new) eine leere Google-Tabelle öffnen und benennen, zum Beispiel „Reunion 2027 Abstimmung“.

2. **Skript einfügen.** In der Tabelle oben auf **Erweiterungen → Apps Script** klicken. Im Editor den vorhandenen Text löschen, den kompletten Inhalt der Datei `apps-script.gs` einfügen und oben auf das Disketten-Symbol (Speichern) klicken.

3. **Als Web-App bereitstellen.** Oben rechts **Bereitstellen → Neue Bereitstellung**. Beim Zahnrad **Web-App** wählen. Einstellen: *Ausführen als* = **Ich**, *Zugriff* = **Jeder**. Auf **Bereitstellen** klicken und den Zugriff mit deinem Google-Konto erlauben. Google zeigt dabei eine Warnung („nicht überprüft“): über **Erweitert** fortfahren, es ist dein eigenes Skript.

4. **Adresse eintragen.** Google zeigt jetzt die **Web-App-URL**. Sie endet auf `/exec`. Kopieren und in `assets/js/data.js` zwischen die Anführungszeichen setzen:
   `const VOTE_ENDPOINT="https://script.google.com/macros/s/…/exec";`
   Datei speichern und den Ordner neu hochladen.

5. **Testen.** Seite öffnen, unten einen Namen wählen und abstimmen. Der Hinweis „Demo-Modus“ ist verschwunden, und in der Tabelle steht im neuen Blatt **Stimmen** eine Zeile mit Zeit, Name, Orten, Wochenenden und der Antwort auf Haus oder Hotel. Testzeilen kannst du dort einfach löschen.

## Gut zu wissen

- Bei den Wochenenden gibt es zwei Stufen: einmal tippen heißt dabei, zweimal tippen heißt „wenn’s sein muss“. In der Tabelle steht die zweite Stufe als „(zur Not)“ hinter dem Termin.
- Pro Name gibt es eine Zeile. Wer noch einmal abstimmt, überschreibt seine alte Stimme.
- Das Ergebnis auf der Seite aktualisiert sich alle paar Sekunden von selbst.
- Wenn du das Skript später änderst: **Bereitstellen → Bereitstellungen verwalten → Stift → Version: Neue Version → Bereitstellen**. Die Adresse bleibt dann gleich.
- Streichst du einen Ort aus der Liste `ORTE_AKTIV`, verschwindet er auch aus Abstimmung und Ergebnis. Schon gespeicherte Stimmen für ihn bleiben in der Tabelle, werden aber nicht mehr angezeigt.
- Wer die Adresse kennt, kann für jeden der zehn Namen abstimmen. Für eine Runde unter Freunden reicht das, ein Passwortschutz ist es nicht.
