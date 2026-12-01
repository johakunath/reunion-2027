/**
 * Reunion 2027: Abstimmung in einer Google-Tabelle speichern und auslesen.
 *
 * Dieses Skript gehört in die Tabelle (Erweiterungen > Apps Script), nicht auf die Website.
 * Einrichtung in fünf Schritten: siehe ABSTIMMUNG-EINRICHTEN.md im selben Ordner.
 *
 * Die Tabelle bekommt automatisch ein Blatt "Stimmen" mit sechs Spalten:
 *   Zeit | Name | Orte | Wochenenden | Schlafen | Kommentar
 * In der Spalte Wochenenden steht hinter einem Termin "(zur Not)", wenn jemand ihn nur als "wenn's sein muss" markiert hat.
 * Pro Name gibt es genau eine Zeile. Wer noch einmal abstimmt, überschreibt seine Zeile.
 */

var BLATT = 'Stimmen';
var KOPF = ['Zeit', 'Name', 'Orte', 'Wochenenden', 'Schlafen', 'Kommentar'];
var SCHLAFEN = ['Haus', 'Hotel', 'Egal'];

// Nur diese Vornamen dürfen abstimmen (wie auf der Website).
var NAMEN = ['Johannes', 'Georg', 'Dominik', 'Marcus', 'Marco', 'Alexander', 'Martin', 'Manu', 'Julian', 'Felix'];

/** Lesen: liefert alle Stimmen. Mit ?action=vote&name=...&places=A|B&dates=X|Y&sleep=Haus wird auch gespeichert (Ausweichweg). */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'vote') {
    return antwort(speichern({ name: p.name, places: teilen(p.places), dates: teilen(p.dates), sleep: p.sleep, comment: p.comment }));
  }
  return antwort({ ok: true, votes: lesen() });
}

/** Schreiben: die Website schickt {action:"vote", name, places:[...], dates:[...], sleep:"Haus", comment:"..."} als Text. */
function doPost(e) {
  var daten;
  try {
    daten = JSON.parse(e.postData.contents);
  } catch (err) {
    return antwort({ ok: false, error: 'Daten nicht lesbar' });
  }
  return antwort(speichern(daten));
}

function speichern(d) {
  var name = String((d && d.name) || '').trim();
  if (NAMEN.indexOf(name) < 0) return { ok: false, error: 'Name unbekannt' };
  var orte = sauber(d.places), termine = sauber(d.dates);
  var schlafen = SCHLAFEN.indexOf(String(d.sleep || '')) >= 0 ? String(d.sleep) : '';
  // Freitext: höchstens 500 Zeichen. Ein führendes = + - @ würde die Tabelle als Formel lesen, daher ein Apostroph davor.
  var kommentar = String((d && d.comment) || '').trim().slice(0, 500);
  if (/^[=+\-@]/.test(kommentar)) kommentar = "'" + kommentar;

  var sperre = LockService.getScriptLock();
  sperre.waitLock(10000); // zwei Stimmen gleichzeitig: nacheinander schreiben
  try {
    var blatt = holeBlatt();
    var werte = blatt.getDataRange().getValues();
    var zeile = -1;
    for (var i = 1; i < werte.length; i++) {
      if (String(werte[i][1]).trim() === name) { zeile = i + 1; break; }
    }
    var neu = [new Date(), name, orte.join(', '), termine.join(', '), schlafen, kommentar];
    if (zeile > 0) blatt.getRange(zeile, 1, 1, 6).setValues([neu]);
    else blatt.appendRow(neu);
  } finally {
    sperre.releaseLock();
  }
  return { ok: true, votes: lesen() };
}

function lesen() {
  var werte = holeBlatt().getDataRange().getValues();
  var liste = [];
  for (var i = 1; i < werte.length; i++) {
    var name = String(werte[i][1]).trim();
    if (!name) continue;
    var zeit = werte[i][0];
    liste.push({
      ts: zeit instanceof Date ? zeit.getTime() : 0,
      name: name,
      places: teilen(werte[i][2], ','),
      dates: teilen(werte[i][3], ','),
      sleep: String(werte[i][4] || '').trim(),
      comment: String(werte[i][5] || '').replace(/^'/, '').trim()
    });
  }
  return liste;
}

function holeBlatt() {
  var mappe = SpreadsheetApp.getActiveSpreadsheet();
  var blatt = mappe.getSheetByName(BLATT);
  if (!blatt) {
    blatt = mappe.insertSheet(BLATT);
    blatt.appendRow(KOPF);
    blatt.setFrozenRows(1);
    // Als Text formatieren, damit "7.–9. Mai" nicht als Datum umgedeutet wird
    blatt.getRange('B:F').setNumberFormat('@');
  }
  // Ältere Tabellen ohne Kommentar-Spalte bekommen sie einmalig nachgetragen
  if (blatt.getRange(1, 6).getValue() !== 'Kommentar') {
    blatt.getRange(1, 6).setValue('Kommentar');
    blatt.getRange('F:F').setNumberFormat('@');
  }
  return blatt;
}

function teilen(text, trenner) {
  if (!text) return [];
  return String(text).split(trenner || '|').map(function (s) { return s.trim(); }).filter(function (s) { return s; });
}

function sauber(liste) {
  if (!Array.isArray(liste)) return [];
  return liste.slice(0, 30).map(function (s) { return String(s).replace(/[,|\n\r]/g, ' ').trim().slice(0, 60); }).filter(function (s) { return s; });
}

function antwort(objekt) {
  return ContentService.createTextOutput(JSON.stringify(objekt)).setMimeType(ContentService.MimeType.JSON);
}
