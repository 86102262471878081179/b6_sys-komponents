"use strict";
/* Reine, lokale Logik der Zusatz-Werkzeuge. Kein Netzwerk, keine Speicherung.
   Im Browser als window.B6Werkzeuge, in Node-Tests per require nutzbar. */
(function (global) {
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function zeilen(text) { return String(text || "").replace(/\r\n?/g, "\n").split("\n"); }
  function textZuJson(text) {
    return JSON.stringify({ text: String(text || ""), zeilen: zeilen(text) }, null, 2);
  }
  function jsonFormatieren(text) {
    try {
      var wert = JSON.parse(String(text || ""));
      return { ok: true, ausgabe: JSON.stringify(wert, null, 2), hinweis: "JSON ist gültig und wurde formatiert." };
    } catch (e) {
      return { ok: false, ausgabe: "", hinweis: "JSON ist ungültig: " + e.message };
    }
  }
  function textZuXml(text) {
    var body = zeilen(text).map(function (z, i) {
      return '  <zeile nr="' + (i + 1) + '">' + escapeHtml(z) + "</zeile>";
    }).join("\n");
    return '<?xml version="1.0" encoding="UTF-8"?>\n<dokument>\n' + body + "\n</dokument>";
  }
  function xmlAnzeigen(text) {
    var t = String(text || "").trim();
    if (!t.startsWith("<")) return { ok: true, ausgabe: textZuXml(text), hinweis: "Text wurde als XML-Dokument verpackt (Sonderzeichen maskiert)." };
    var tiefe = 0, out = [];
    t.replace(/>\s+</g, "><").split(/(?<=>)(?=<)/).forEach(function (teil) {
      if (/^<\//.test(teil)) tiefe = Math.max(0, tiefe - 1);
      out.push("  ".repeat(tiefe) + teil);
      if (/^<[^!?/][^>]*[^/]>$/.test(teil)) tiefe += 1;
    });
    return { ok: true, ausgabe: out.join("\n"), hinweis: "XML wird nur angezeigt und eingerückt, nicht ausgeführt. Wohlgeformtheit bitte zusätzlich prüfen." };
  }
  function csvZelle(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
  function textZuCsv(text) {
    return zeilen(text).filter(function (z) { return z.trim() !== ""; }).map(function (z) {
      return z.split(/;|\t|,/).map(function (c) { return csvZelle(c.trim()); }).join(";");
    }).join("\n");
  }
  function textZuMarkdown(text) {
    return zeilen(text).map(function (z) { return z.replace(/\s+$/, ""); }).join("\n").trim() + "\n";
  }
  function textZuHtml(text) {
    var absaetze = String(text || "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)
      .filter(function (a) { return a.trim() !== ""; })
      .map(function (a) { return "<p>" + a.split("\n").map(escapeHtml).join("<br>") + "</p>"; });
    return absaetze.join("\n");
  }
  function normalisieren(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function alleWerte(wert, ziel) {
    if (wert == null) return ziel;
    if (Array.isArray(wert)) { wert.forEach(function (w) { alleWerte(w, ziel); }); return ziel; }
    if (typeof wert === "object") { Object.keys(wert).forEach(function (k) { alleWerte(wert[k], ziel); }); return ziel; }
    ziel.push(String(wert)); return ziel;
  }
  /* Generische Suche über beliebige lokale JSON-Einträge (Gesetzesbibliothek). */
  function lexikonSuche(eintraege, anfrage, limit) {
    var begriffe = normalisieren(anfrage).split(" ").filter(Boolean);
    if (!begriffe.length || !Array.isArray(eintraege)) return [];
    var treffer = [];
    eintraege.forEach(function (eintrag) {
      var heu = normalisieren(alleWerte(eintrag, []).join(" "));
      if (!begriffe.every(function (b) { return heu.indexOf(b) !== -1; })) return;
      var titel = normalisieren([eintrag.titel, eintrag.kurztitel, eintrag.kuerzel, eintrag.gesetz, eintrag.norm].filter(Boolean).join(" "));
      var punkte = begriffe.reduce(function (summe, b) { return summe + (titel.indexOf(b) !== -1 ? 3 : 1); }, 0);
      treffer.push({ eintrag: eintrag, punkte: punkte });
    });
    treffer.sort(function (a, b) { return b.punkte - a.punkte; });
    return treffer.slice(0, limit || 20).map(function (t) { return t.eintrag; });
  }
  function formatDatum(ms) {
    var d = new Date(ms);
    function p(n) { return String(n).padStart(2, "0"); }
    return p(d.getUTCDate()) + "." + p(d.getUTCMonth() + 1) + "." + d.getUTCFullYear();
  }
  function datenExtrahieren(text) {
    var quelle = String(text || ""), treffer = [], ungueltig = [], m;
    var re = /\b(\d{2})\.(\d{2})\.(\d{4})\b/g;
    while ((m = re.exec(quelle)) !== null) {
      var tag = +m[1], monat = +m[2], jahr = +m[3];
      var ms = Date.UTC(jahr, monat - 1, tag);
      var d = new Date(ms);
      var start = Math.max(0, m.index - 90), ende = Math.min(quelle.length, m.index + m[0].length + 90);
      var kontext = quelle.slice(start, ende).replace(/\s+/g, " ").trim();
      if (d.getUTCDate() !== tag || d.getUTCMonth() !== monat - 1 || d.getUTCFullYear() !== jahr) {
        ungueltig.push({ datum: m[0], index: m.index, kontext: kontext }); continue;
      }
      var davor = quelle.slice(Math.max(0, m.index - 120), m.index);
      var satz = davor.split(/[.!?;\n]/).pop().replace(/\b\d{2}\.\d{2}\.\d{4}\b/g, " ");
      var ereignis = normalisieren(satz).split(" ").filter(function (w) {
        return ["am", "vom", "den", "der", "die", "das", "und", "ist", "war", "wurde"].indexOf(w) === -1;
      }).slice(-6).join(" ");
      treffer.push({ datum: m[0], iso: d.toISOString().slice(0, 10), zeit: ms, index: m.index, kontext: kontext, ereignis: ereignis });
    }
    return { daten: treffer, ungueltig: ungueltig };
  }
  function logikScan(text, heuteIso) {
    var extrakt = datenExtrahieren(text);
    var daten = extrakt.daten;
    var heute = heuteIso ? Date.parse(heuteIso + "T00:00:00Z") : Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
    var sortiert = daten.slice().sort(function (a, b) { return a.zeit - b.zeit || a.index - b.index; });
    var abstaende = [];
    for (var i = 1; i < sortiert.length; i++) {
      abstaende.push({ von: sortiert[i - 1].datum, bis: sortiert[i].datum,
        tage: Math.round((sortiert[i].zeit - sortiert[i - 1].zeit) / 86400000) });
    }
    var widersprueche = [];
    daten.forEach(function (d) {
      if (d.zeit > heute) widersprueche.push({ art: "zukunft", datum: d.datum, kontext: d.kontext,
        erklaerung: "Das Datum liegt in der Zukunft.",
        warumWichtig: "Zukunftsdaten können Tippfehler sein oder eine noch nicht eingetretene Frist bezeichnen.",
        naechsterPruefschritt: "Jahreszahl und Anlass im Original prüfen; falls Frist: Enddatum gesondert notieren." });
    });
    for (var j = 1; j < daten.length; j++) {
      if (daten[j].zeit < daten[j - 1].zeit) widersprueche.push({ art: "reihenfolge",
        datum: daten[j].datum, kontext: daten[j].kontext,
        erklaerung: "Im Text folgt " + daten[j].datum + " auf " + daten[j - 1].datum + ", ist also früher: Die Reihenfolge im Text ist nicht chronologisch.",
        warumWichtig: "Eine verdrehte Reihenfolge kann Abläufe, Zustellungen oder Fristen falsch darstellen.",
        naechsterPruefschritt: "Beide Stellen im Original vergleichen und die tatsächliche Abfolge festhalten." });
    }
    var gruppen = {};
    daten.forEach(function (d) {
      if (d.ereignis && d.ereignis.length >= 8) (gruppen[d.ereignis] = gruppen[d.ereignis] || []).push(d);
    });
    Object.keys(gruppen).forEach(function (key) {
      var liste = gruppen[key];
      var einmalig = Array.from(new Set(liste.map(function (d) { return d.datum; })));
      if (einmalig.length > 1) widersprueche.push({ art: "gleiches-ereignis", datum: einmalig.join(" / "),
        kontext: liste[0].kontext,
        erklaerung: "Gleiches Ereignis (" + key + ") mit unterschiedlichen Daten: " + einmalig.join(", ") + ".",
        warumWichtig: "Abweichende Daten zum selben Ereignis verändern Fristen und Glaubwürdigkeit der Darstellung.",
        naechsterPruefschritt: "Beleg mit dem maßgeblichen Datum suchen und die Abweichung schriftlich festhalten." });
    });
    extrakt.ungueltig.forEach(function (d) {
      widersprueche.push({ art: "ungueltig", datum: d.datum, kontext: d.kontext,
        erklaerung: "Kein gültiges Kalenderdatum.",
        warumWichtig: "Ungültige Daten lassen sich keiner Frist zuordnen.",
        naechsterPruefschritt: "Schreibweise im Original prüfen." });
    });
    var gesehen = {}, fristen = [];
    sortiert.forEach(function (d) {
      if (gesehen[d.datum]) return; gesehen[d.datum] = true;
      fristen.push({ start: d.datum, tage: 14, ende: formatDatum(d.zeit + 14 * 86400000) });
    });
    return { daten: daten, sortiert: sortiert, abstaende: abstaende,
      widersprueche: widersprueche, fristen14: fristen,
      erklaerung: daten.length
        ? "Gefunden: " + daten.length + " Datum/Daten, chronologisch sortiert, mit Abständen, 14-Tage-Fristen und " + widersprueche.length + " Prüfhinweis(en). Reine Textanalyse, keine Rechtsberatung; Fristen immer am Original und an der einschlägigen Vorschrift prüfen."
        : "Kein Datum im Format TT.MM.JJJJ gefunden. Bitte Text mit Datumsangaben einfügen und erneut prüfen." };
  }
  var api = { escapeHtml: escapeHtml, textZuJson: textZuJson, jsonFormatieren: jsonFormatieren,
    textZuXml: textZuXml, xmlAnzeigen: xmlAnzeigen, textZuCsv: textZuCsv,
    textZuMarkdown: textZuMarkdown, textZuHtml: textZuHtml, normalisieren: normalisieren,
    lexikonSuche: lexikonSuche, datenExtrahieren: datenExtrahieren, logikScan: logikScan,
    formatDatum: formatDatum };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.B6Werkzeuge = api;
})(typeof window !== "undefined" ? window : globalThis);
