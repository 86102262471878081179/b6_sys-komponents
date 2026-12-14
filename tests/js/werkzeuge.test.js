"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const W = require("../../assets/werkzeuge-logik.js");

test("Format: Text zu JSON, XML, CSV, Markdown, HTML", () => {
  assert.deepEqual(JSON.parse(W.textZuJson("a\nb")), { text: "a\nb", zeilen: ["a", "b"] });
  assert.match(W.textZuXml("<x>"), /&lt;x&gt;/);
  assert.equal(W.textZuCsv("a;b\nc,d"), '"a";"b"\n"c";"d"');
  assert.equal(W.textZuMarkdown("# Titel  "), "# Titel\n");
  assert.equal(W.textZuHtml("<b>hi</b>"), "<p>&lt;b&gt;hi&lt;/b&gt;</p>");
});

test("Format: JSON formatieren und validieren", () => {
  assert.equal(W.jsonFormatieren('{"a":1}').ok, true);
  assert.match(W.jsonFormatieren('{"a":1}').ausgabe, /"a": 1/);
  assert.equal(W.jsonFormatieren("{kaputt").ok, false);
  const xml = W.xmlAnzeigen("<a><b>1</b></a>");
  assert.equal(xml.ok, true);
  assert.match(xml.ausgabe, /<b>1<\/b>/);
});

test("Lexikon: generische Suche ueber lokale JSON-Eintraege", () => {
  const eintraege = [
    { titel: "Sozialgesetzbuch", kuerzel: "SGB V", rechtsgebiet: "Sozialrecht" },
    { gesetz: "BGB", norm: "§ 242", kurztitel: "Treu und Glauben" },
    { titel: "Strafgesetzbuch", kuerzel: "StGB" },
  ];
  assert.equal(W.lexikonSuche(eintraege, "sgb")[0].kuerzel, "SGB V");
  assert.equal(W.lexikonSuche(eintraege, "treu glauben")[0].gesetz, "BGB");
  assert.deepEqual(W.lexikonSuche(eintraege, "gibtesnicht"), []);
});

test("Daten- und Fristenprüfung: sortieren, Abstaende, 14-Tage-Fristen", () => {
  const r = W.logikScan("Anhörung am 16.01.2026. Bescheid vom 02.01.2026.", "2026-12-14");
  assert.deepEqual(r.sortiert.map((d) => d.datum), ["02.01.2026", "16.01.2026"]);
  assert.deepEqual(r.abstaende, [{ von: "02.01.2026", bis: "16.01.2026", tage: 14 }]);
  assert.equal(r.fristen14[0].ende, "16.01.2026");
  assert.ok(r.widersprueche.some((w) => w.art === "reihenfolge"));
});

test("Daten- und Fristenprüfung: Zukunft, gleiches Ereignis, ungueltiges Datum", () => {
  const text = "Bescheid am 10.01.2026. Bescheid am 12.01.2026. Termin am 01.01.2099. Fehler am 31.02.2026.";
  const r = W.logikScan(text, "2026-12-14");
  const arten = r.widersprueche.map((w) => w.art);
  assert.ok(arten.includes("zukunft"), arten.join(","));
  assert.ok(arten.includes("gleiches-ereignis"), arten.join(","));
  assert.ok(arten.includes("ungueltig"), arten.join(","));
  for (const w of r.widersprueche) {
    assert.ok(w.erklaerung && w.kontext && w.warumWichtig && w.naechsterPruefschritt);
  }
  assert.match(r.erklaerung, /keine Rechtsberatung/);
});

test("Karten: Gesetzesbuecher, DIN, Muster, Justiz nur als Links", () => {
  const html = fs.readFileSync("index.html", "utf8");
  for (const slug of ["gg","bgb","stgb","stpo","zpo","vwgo","vwvfg","gvg","bverfgg","sgb_5","sgb_8","sgb_9","bdsg_2018"]) {
    assert.ok(html.includes("https://www.gesetze-im-internet.de/" + slug + "/"), slug);
  }
  assert.ok(html.includes("eur-lex.europa.eu")); for (const titel of ["<strong>GG</strong> – Grundgesetz für die Bundesrepublik Deutschland","<strong>BGB</strong> – Bürgerliches Gesetzbuch","<strong>StGB</strong> – Strafgesetzbuch","<strong>StPO</strong> – Strafprozessordnung","<strong>ZPO</strong> – Zivilprozessordnung","<strong>VwGO</strong> – Verwaltungsgerichtsordnung","<strong>VwVfG</strong> – Verwaltungsverfahrensgesetz","<strong>GVG</strong> – Gerichtsverfassungsgesetz","<strong>BVerfGG</strong> – Bundesverfassungsgerichtsgesetz","<strong>SGB V</strong> – Sozialgesetzbuch Fünftes Buch","<strong>SGB VIII</strong> – Sozialgesetzbuch Achtes Buch","<strong>SGB IX</strong> – Sozialgesetzbuch Neuntes Buch","<strong>BDSG</strong> – Bundesdatenschutzgesetz","<strong>DSGVO</strong> – Datenschutz-Grundverordnung"]) assert.ok(html.includes(titel), titel);
  for (const din of ["DIN 5005","DIN 5008","DIN 676","DIN A4","din.de/de/suche"]) assert.ok(html.includes(din), din);
  assert.match(html, /DIN-Texte sind urheberrechtlich geschützt/);
  for (const m of ["muster-beschwerde","muster-fristwahrung","muster-akteneinsicht","muster-widerspruch","muster-herausgabe"]) {
    assert.ok(html.includes('id="' + m + '"'), m);
    assert.ok(html.includes('data-copy="' + m + '"'), m);
  }
  for (const d of ["justiz.nrw.de","justiz.de","bundesgerichtshof.de","bundesverfassungsgericht.de","gesetze-im-internet.de","recht.nrw.de","beck-online.de"]) {
    assert.ok(html.includes(d), d);
  }
  assert.match(html, /Zugang\/Abo nötig/);
});

test("Karten: 18 Komponenten Register ohne Messwerte", () => {
  const html = fs.readFileSync("index.html", "utf8");
  assert.equal((html.match(/data-komponente/g) || []).length, 18);
  for (const ebene of ["REAL_PROD","FICTION_SYS","THEATER_ALPHA"]) assert.ok(html.includes(ebene), ebene);
  const abschnitt = html.slice(html.indexOf('id="komponenten-register"'), html.indexOf('id="lexikon"'));
  assert.doesNotMatch(abschnitt, /\d+\s*(ms|Millisekunden|Latenz:)/);
  assert.match(abschnitt, /Status aller Einträge: Register/); for (const name of ["Not-Stopp","Formprüfung","WORM-Protokoll","Zugriffswächter","Beweis-Kette","Verfahrens-Kopplung","Zeitmessung","Archiv","Topologie-Router","Navigation","Normen-Würfel","Schlüsseltresor","Textfilter","Köder-Schnittstelle","Dokumenten-Scanner","Markierungs-Protokoll","Entflechtung","Pforte 0 Zeitveto"]) assert.ok(abschnitt.includes(name), name); assert.doesNotMatch(abschnitt, /Sovereign Stop|Judicial Check|WORM Ledger|KrakenGuard|Evidence Aorta|Zwangsklammer|Chronometer|Thoth-Matrix|Ezechiel-Wheel|T-5000 Navigator|Lexiva Cube|Post-Quantum Vault|Rhabarberbarbara|Mettwurst-API|Scannerwaldrat|Anus-Sticker|White Dragon|Fail-Closed|DNA/);
});

test("Karten: Dokumenten-Scanner, Format, Lexikon, Daten- und Fristenprüfung", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const js = fs.readFileSync("assets/werkzeuge.js", "utf8");
  assert.match(html, /<h3>Dokumenten-Scanner<\/h3>/);
  for (const id of ["scan-video","scan-datei","scan-text","format-eingabe","format-ausgabe","format-download","lexikon-form","logik-eingabe","logik-ergebnis"]) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.match(js, /getUserMedia/);
  assert.match(js, /TextDetector/);
  assert.match(js, /OCR nicht verfügbar/);
  assert.match(js, /bibliothek\/quellen\.json/);
  assert.match(js, /bibliothek\/normen\.json/);
  const vercel = fs.readFileSync("vercel.json", "utf8");
  assert.match(vercel, /camera=\(self\)/);
});
