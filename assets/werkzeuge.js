"use strict";
/* Verdrahtung der Zusatz-Werkzeuge. Alles lokal; Netzwerk nur fuer die
   gleichnamigen lokalen JSON-Dateien der Gesetzesbibliothek (gleiche Herkunft)
   und fuer Links, die der Nutzer selbst anklickt. */
(function () {
  var W = window.B6Werkzeuge;
  if (!W) return;
  function $(id) { return document.getElementById(id); }
  function el(tag, text, klasse) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (klasse) n.className = klasse;
    return n;
  }
  function status(id, text) { var n = $(id); if (n) n.textContent = text; }

  /* Muster kopieren */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var ziel = $(btn.getAttribute("data-copy"));
      if (!ziel) return;
      var text = ziel.value != null && ziel.tagName === "TEXTAREA" ? ziel.value : ziel.textContent;
      function fertig(ok) { status("muster-status", ok ? "Muster kopiert. Platzhalter in [eckigen Klammern] bitte ersetzen." : "Kopieren nicht möglich: Text bitte manuell markieren."); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { fertig(true); }, function () { fertig(false); });
      } else if (ziel.select) { ziel.select(); fertig(document.execCommand && document.execCommand("copy")); }
      else fertig(false);
    });
  });

  /* Format-Werkzeuge */
  var letztesFormat = { endung: "txt", typ: "text/plain;charset=utf-8" };
  var formate = {
    json: { endung: "json", typ: "application/json;charset=utf-8", fn: function (t) { return { ausgabe: W.textZuJson(t), hinweis: "Text als JSON verpackt (Felder text und zeilen)." }; } },
    "json-format": { endung: "json", typ: "application/json;charset=utf-8", fn: function (t) { return W.jsonFormatieren(t); } },
    xml: { endung: "xml", typ: "application/xml;charset=utf-8", fn: function (t) { return W.xmlAnzeigen(t); } },
    csv: { endung: "csv", typ: "text/csv;charset=utf-8", fn: function (t) { return { ausgabe: W.textZuCsv(t), hinweis: "CSV mit Semikolon-Trennung; Zellen in Anführungszeichen." }; } },
    markdown: { endung: "md", typ: "text/markdown;charset=utf-8", fn: function (t) { return { ausgabe: W.textZuMarkdown(t), hinweis: "Markdown-Text erzeugt (Zeilen und Absätze bleiben erhalten)." }; } },
    html: { endung: "html", typ: "text/html;charset=utf-8", fn: function (t) { return { ausgabe: W.textZuHtml(t), hinweis: "HTML-Absätze erzeugt; Sonderzeichen sind maskiert, nichts wird ausgeführt." }; } }
  };
  document.querySelectorAll("[data-format]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = formate[btn.getAttribute("data-format")];
      var eingabe = $("format-eingabe"), ausgabe = $("format-ausgabe");
      if (!f || !eingabe || !ausgabe) return;
      var ergebnis = f.fn(eingabe.value);
      ausgabe.value = ergebnis.ausgabe || "";
      letztesFormat = f;
      status("format-status", ergebnis.hinweis);
    });
  });
  var dl = $("format-download");
  if (dl) dl.addEventListener("click", function () {
    var ausgabe = $("format-ausgabe");
    if (!ausgabe || !ausgabe.value) { status("format-status", "Noch keine Ausgabe vorhanden: zuerst ein Format wählen."); return; }
    var url = URL.createObjectURL(new Blob([ausgabe.value], { type: letztesFormat.typ }));
    var a = document.createElement("a");
    a.href = url; a.download = "werkzeug-ausgabe." + letztesFormat.endung;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    status("format-status", "Download lokal erzeugt: werkzeug-ausgabe." + letztesFormat.endung);
  });

  /* Lexikon-Suche ueber die lokale Gesetzesbibliothek (JSON, gleiche Herkunft) */
  var bibliothek = null;
  function ladeBibliothek() {
    if (bibliothek) return Promise.resolve(bibliothek);
    return Promise.all(["bibliothek/quellen.json", "bibliothek/normen.json"].map(function (pfad) {
      return fetch(pfad).then(function (r) { if (!r.ok) throw new Error(pfad + " " + r.status); return r.json(); });
    })).then(function (teile) {
      bibliothek = [];
      teile.forEach(function (teil) { if (Array.isArray(teil)) bibliothek = bibliothek.concat(teil); });
      return bibliothek;
    });
  }
  function eintragTitel(e) {
    return e.titel || e.kurztitel || [e.gesetz, e.norm].filter(Boolean).join(" ") || e.kuerzel || e.id || "Eintrag";
  }
  function eintragLink(e) {
    var gefunden = null;
    Object.keys(e).forEach(function (k) {
      if (!gefunden && typeof e[k] === "string" && /^https:\/\//.test(e[k])) gefunden = e[k];
    });
    return gefunden;
  }
  var lexForm = $("lexikon-form");
  if (lexForm) lexForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var anfrage = $("lexikon-suche").value;
    var liste = $("lexikon-ergebnisse");
    status("lexikon-status", "Lokale Gesetzesbibliothek wird durchsucht …");
    ladeBibliothek().then(function (eintraege) {
      var treffer = W.lexikonSuche(eintraege, anfrage, 20);
      liste.replaceChildren();
      treffer.forEach(function (e) {
        var li = el("li");
        li.appendChild(el("strong", eintragTitel(e)));
        var meta = [e.kuerzel, e.art, e.rechtsgebiet, e.gesetz, e.norm, e.stand].filter(Boolean).join(" · ");
        if (meta) li.appendChild(el("span", " — " + meta));
        var link = eintragLink(e);
        if (link) {
          li.appendChild(document.createTextNode(" "));
          var a = el("a", "offizielle Quelle");
          a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer";
          li.appendChild(a);
        }
        liste.appendChild(li);
      });
      status("lexikon-status", treffer.length
        ? treffer.length + " Treffer in " + eintraege.length + " lokalen Einträgen (Quellen und Normen). Nur Registerdaten, keine Gesetzestexte."
        : "Keine Treffer in der lokalen Gesetzesbibliothek. Anderen Begriff versuchen oder oben in den Gesetzesbüchern die offizielle Quelle öffnen.");
    }).catch(function (fehler) {
      status("lexikon-status", "Lokale Bibliothek konnte nicht geladen werden: " + fehler.message);
    });
  });

  /* Komponenten-Register filtern */
  var komponentenFilter = $("komponenten-filter");
  if (komponentenFilter) komponentenFilter.addEventListener("change", function () {
    var wert = komponentenFilter.value, sichtbar = 0;
    document.querySelectorAll("[data-komponente]").forEach(function (zeile) {
      var zeigen = !wert || zeile.getAttribute("data-ebene") === wert;
      zeile.hidden = !zeigen; if (zeigen) sichtbar += 1;
    });
    status("komponenten-status", sichtbar + " von 18 Register-Einträgen sichtbar. Status aller Einträge: Register (kein Live-Status, keine Messwerte).");
  });

  /* Daten- und Fristenprüfung: Daten, Reihenfolge, Widersprueche, Fristen */
  var logikBtn = $("logik-pruefen");
  if (logikBtn) logikBtn.addEventListener("click", function () {
    var r = W.logikScan($("logik-eingabe").value);
    var ziel = $("logik-ergebnis");
    ziel.replaceChildren();
    ziel.appendChild(el("p", r.erklaerung));
    if (r.sortiert.length) {
      ziel.appendChild(el("h4", "Chronologische Reihenfolge"));
      var ol = el("ol");
      r.sortiert.forEach(function (d) { ol.appendChild(el("li", d.datum + " — " + d.kontext)); });
      ziel.appendChild(ol);
      ziel.appendChild(el("h4", "Abstände in Tagen"));
      var ul = el("ul");
      if (!r.abstaende.length) ul.appendChild(el("li", "Nur ein Datum: kein Abstand berechenbar."));
      r.abstaende.forEach(function (a) { ul.appendChild(el("li", a.von + " → " + a.bis + ": " + a.tage + " Tag(e)")); });
      ziel.appendChild(ul);
      ziel.appendChild(el("h4", "14-Tage-Fristen (rein rechnerisch ab Datum)"));
      var fl = el("ul");
      r.fristen14.forEach(function (f) { fl.appendChild(el("li", f.start + " + 14 Tage = " + f.ende)); });
      ziel.appendChild(fl);
    }
    ziel.appendChild(el("h4", "Widersprüche und Prüfhinweise"));
    if (!r.widersprueche.length) ziel.appendChild(el("p", "Keine Widersprüche gefunden: kein Zukunftsdatum, Reihenfolge chronologisch, keine doppelten Ereignisse mit abweichenden Daten."));
    r.widersprueche.forEach(function (w) {
      var box = el("div", null, "pruefhinweis");
      box.appendChild(el("strong", "⚠ " + w.datum + ": " + w.erklaerung));
      box.appendChild(el("p", "Kontext: " + w.kontext));
      box.appendChild(el("p", "Warum wichtig: " + w.warumWichtig));
      box.appendChild(el("p", "Nächster Prüfschritt: " + w.naechsterPruefschritt));
      ziel.appendChild(box);
    });
  });

  /* Dokumenten-Scanner: Kamera, Upload, OCR nur wenn verfuegbar */
  var stream = null;
  function scanStatus(t) { status("scan-status", t); }
  function ocrHinweis() {
    return ("TextDetector" in window)
      ? "OCR ist in diesem Browser verfügbar (TextDetector)."
      : "OCR nicht verfügbar: Dieser Browser bietet keine TextDetector-Schnittstelle. Bitte Text unten einfügen oder eine TXT-Datei laden.";
  }
  scanStatus("Bereit. Kamera startet nur auf Klick und nur lokal. " + ocrHinweis());
  function ocrAufBild(quelle) {
    if (!("TextDetector" in window)) { scanStatus(ocrHinweis()); return Promise.resolve(); }
    return new window.TextDetector().detect(quelle).then(function (bloecke) {
      var text = bloecke.map(function (b) { return b.rawValue || ""; }).filter(Boolean).join("\n");
      if (text) { $("scan-text").value = text; scanStatus("OCR abgeschlossen: " + bloecke.length + " Textblock/-blöcke erkannt. Bitte gegen das Original prüfen."); }
      else scanStatus("OCR abgeschlossen, aber kein Text erkannt. Bitte näher heran, Licht verbessern oder Text einfügen.");
    }).catch(function (e) { scanStatus("OCR fehlgeschlagen: " + e.message + " Bitte Text einfügen."); });
  }
  var startBtn = $("scan-start"), stopBtn = $("scan-stop"), fotoBtn = $("scan-foto");
  if (startBtn) startBtn.addEventListener("click", function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      scanStatus("Kamera nicht verfügbar: getUserMedia wird von diesem Browser/Kontext nicht angeboten. Datei-Upload oder Text einfügen geht trotzdem."); return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function (s) {
      stream = s;
      var video = $("scan-video");
      video.srcObject = s; video.hidden = false;
      return video.play();
    }).then(function () {
      scanStatus("Kamera läuft lokal (Vorschau). Nichts wird hochgeladen. " + ocrHinweis());
    }).catch(function (e) {
      scanStatus("Kamera konnte nicht gestartet werden (" + e.name + "). Berechtigung prüfen oder Datei-Upload nutzen.");
    });
  });
  function kameraStoppen() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    var video = $("scan-video"); video.srcObject = null; video.hidden = true;
  }
  if (stopBtn) stopBtn.addEventListener("click", function () { kameraStoppen(); scanStatus("Kamera gestoppt."); });
  if (fotoBtn) fotoBtn.addEventListener("click", function () {
    var video = $("scan-video"), canvas = $("scan-canvas");
    if (!stream || !video.videoWidth) { scanStatus("Erst die Kamera starten, dann ein Bild aufnehmen."); return; }
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.hidden = false;
    scanStatus("Bild aufgenommen (nur lokal im Browser). " + ocrHinweis());
    ocrAufBild(canvas);
  });
  var datei = $("scan-datei");
  if (datei) datei.addEventListener("change", function () {
    var f = datei.files && datei.files[0];
    if (!f) return;
    var bild = $("scan-bild"), pdf = $("scan-pdf");
    bild.hidden = true; pdf.hidden = true;
    if (/^text\//.test(f.type) || /\.txt$/i.test(f.name)) {
      f.text().then(function (t) {
        $("scan-text").value = t;
        scanStatus("TXT-Datei lokal gelesen: " + f.name + " (" + t.length + " Zeichen).");
      });
    } else if (/^image\//.test(f.type)) {
      var url = URL.createObjectURL(f);
      bild.src = url; bild.hidden = false;
      bild.onload = function () { scanStatus("Bild lokal geladen: " + f.name + ". " + ocrHinweis()); ocrAufBild(bild); };
    } else if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
      pdf.src = URL.createObjectURL(f); pdf.hidden = false;
      scanStatus("PDF lokal geladen: " + f.name + ". Vorschau unten. Ehrlich: Ohne lokale PDF-Bibliothek wird hier kein Text aus dem PDF extrahiert und kein OCR über PDF-Seiten ausgeführt. Bitte Text kopieren und unten einfügen.");
    } else {
      scanStatus("Dateityp nicht unterstützt: " + (f.type || f.name) + ". Bitte Bild, PDF oder TXT wählen.");
    }
  });
  var uebernehmen = $("scan-uebernehmen");
  if (uebernehmen) uebernehmen.addEventListener("click", function () {
    var text = $("scan-text").value;
    if (!text.trim()) { scanStatus("Kein Text vorhanden: erst scannen, Datei laden oder Text einfügen."); return; }
    var logik = $("logik-eingabe"), format = $("format-eingabe");
    if (logik) logik.value = text;
    if (format) format.value = text;
    scanStatus("Text lokal in Daten- und Fristenprüfung und Format-Werkzeuge übernommen.");
  });
})();
