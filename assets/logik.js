"use strict";

/*
 * Reine, testbare Logik der statischen b6_sys-Seite.
 * UMD: im Browser als window.B6Logik, in Node per require().
 * Kein DOM, kein Netzwerk, keine Speicherung. Die Hash-Funktion wird
 * übergeben (Browser: Web Crypto, Tests: Node crypto).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.B6Logik = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Exakte Kopie von core/runtime-governance/policy_rules.json.
  // tests/js/logik.test.js gleicht diese Daten bei jedem Lauf mit der
  // JSON-Datei ab, damit Browser und Python-Engine nicht auseinanderlaufen.
  var POLICY_VERSION = "1.0.0";
  var POLICY_RULES = Object.freeze([
    Object.freeze({
      action: "publish_secrets_publicly",
      description: "Passwörter, API-Schlüssel, Tokens und andere Secrets werden nicht öffentlich veröffentlicht.",
      effect: "deny",
      id: "deny-public-secrets"
    }),
    Object.freeze({
      action: "publish_case_data_publicly",
      description: "Fallakten und Falldaten werden nicht öffentlich veröffentlicht.",
      effect: "deny",
      id: "deny-public-case-data"
    }),
    Object.freeze({
      action: "publish_health_or_minor_data_publicly",
      description: "Gesundheitsdaten und Daten Minderjähriger werden nicht öffentlich veröffentlicht.",
      effect: "deny",
      id: "deny-public-health-or-minor-data"
    }),
    Object.freeze({
      action: "publish_claim_without_evidence",
      description: "Eine öffentliche Behauptung ohne Beleg braucht vorher eine menschliche Prüfung.",
      effect: "review",
      id: "review-claim-without-evidence"
    }),
    Object.freeze({
      action: "build_document_index",
      description: "Ein normaler Dokumentenindex ist erlaubt; die Einstufung der Inhalte bleibt Sache des Aufrufers.",
      effect: "allow",
      id: "allow-document-index"
    })
  ]);

  /*
   * Dieselbe Semantik wie die Python-Engine: nur exakte Aktionsnamen
   * (Groß-/Kleinschreibung und Leerzeichen zählen), Vorrang
   * deny > review > allow, unbekannte Aktion = review.
   * Es werden keine Inhalte gescannt.
   */
  function evaluatePolicy(action, rules) {
    var list = rules === undefined ? POLICY_RULES : rules;
    if (typeof action !== "string" || action.trim() === "") {
      throw new Error("Aktion muss eine nicht leere Zeichenkette sein.");
    }
    if (!Array.isArray(list)) {
      throw new Error("Regeln müssen eine Liste sein.");
    }
    var matches = list.filter(function (rule) { return rule.action === action; });
    var ids = matches.map(function (rule) { return rule.id; });
    if (matches.length === 0) {
      return { action: action, effect: "review", reason: "no_matching_rule", ruleIds: [], descriptions: [] };
    }
    var effects = matches.map(function (rule) { return rule.effect; });
    var effect = effects.indexOf("deny") !== -1 ? "deny"
      : effects.indexOf("review") !== -1 ? "review" : "allow";
    return {
      action: action,
      effect: effect,
      reason: effect + "_rule_matched",
      ruleIds: ids,
      descriptions: matches.map(function (rule) { return rule.description; })
    };
  }

  // ---- Sitzungs-Hashkette -------------------------------------------------
  var CHAIN_FORMAT = "b6_sys-sitzungs-hashkette";
  var CHAIN_VERSION = 1;
  var GENESIS = "0".repeat(64);
  var MAX_CHAIN_ENTRIES = 1000;
  var MAX_ENTRY_TEXT = 5000;
  var MAX_IMPORT_BYTES = 1024 * 1024;
  var HEX64 = /^[0-9a-f]{64}$/;

  function chainPreimage(entry) {
    return entry.prev + "|" + entry.time + "|" + entry.text;
  }

  function isPlainObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  function exactKeys(obj, keys, where) {
    var actual = Object.keys(obj).sort();
    var expected = keys.slice().sort();
    if (actual.length !== expected.length || actual.some(function (k, i) { return k !== expected[i]; })) {
      throw new Error(where + ": unerwartete Felder (erlaubt: " + expected.join(", ") + ").");
    }
  }

  function validateEntry(entry, index) {
    var where = "Eintrag " + index;
    if (!isPlainObject(entry)) throw new Error(where + ": kein Objekt.");
    exactKeys(entry, ["text", "time", "prev", "hash"], where);
    if (typeof entry.text !== "string" || entry.text.length === 0 || entry.text.length > MAX_ENTRY_TEXT) {
      throw new Error(where + ": Text fehlt oder ist länger als " + MAX_ENTRY_TEXT + " Zeichen.");
    }
    if (typeof entry.time !== "string" || Number.isNaN(Date.parse(entry.time)) ||
        new Date(entry.time).toISOString() !== entry.time) {
      throw new Error(where + ": Zeit ist kein kanonischer ISO-Zeitstempel.");
    }
    if (!HEX64.test(entry.prev) || !HEX64.test(entry.hash)) {
      throw new Error(where + ": prev/hash müssen 64 kleingeschriebene Hex-Zeichen sein.");
    }
    return { text: entry.text, time: entry.time, prev: entry.prev, hash: entry.hash };
  }

  function validateChainShape(entries) {
    if (!Array.isArray(entries)) throw new Error("Kette ist keine Liste.");
    if (entries.length > MAX_CHAIN_ENTRIES) {
      throw new Error("Kette hat mehr als " + MAX_CHAIN_ENTRIES + " Einträge.");
    }
    return entries.map(validateEntry);
  }

  async function createEntry(chain, text, time, hashText) {
    if (typeof text !== "string" || text.trim() === "") {
      throw new Error("Eintrag darf nicht leer sein.");
    }
    if (text.length > MAX_ENTRY_TEXT) {
      throw new Error("Eintrag ist länger als " + MAX_ENTRY_TEXT + " Zeichen.");
    }
    if (chain.length >= MAX_CHAIN_ENTRIES) {
      throw new Error("Kette hat bereits " + MAX_CHAIN_ENTRIES + " Einträge.");
    }
    var prev = chain.length ? chain[chain.length - 1].hash : GENESIS;
    var entry = { text: text, time: time, prev: prev, hash: "" };
    entry.hash = await hashText(chainPreimage(entry));
    return validateEntry(entry, chain.length);
  }

  /* Rechnet jeden Hash neu; meldet den ersten Bruch mit Index und Grund. */
  async function verifyChain(entries, hashText) {
    var chain = validateChainShape(entries);
    var prev = GENESIS;
    for (var i = 0; i < chain.length; i++) {
      if (chain[i].prev !== prev) {
        return { ok: false, count: chain.length, brokenAt: i, reason: "prev passt nicht zum vorherigen Hash" };
      }
      if (chain[i].hash !== await hashText(chainPreimage(chain[i]))) {
        return { ok: false, count: chain.length, brokenAt: i, reason: "Hash stimmt nicht mit dem Inhalt überein" };
      }
      prev = chain[i].hash;
    }
    return { ok: true, count: chain.length, brokenAt: null, reason: "" };
  }

  function exportChain(entries) {
    return JSON.stringify(
      { format: CHAIN_FORMAT, version: CHAIN_VERSION, entries: validateChainShape(entries) },
      null, 2
    ) + "\n";
  }

  /*
   * Strikter Import: Größenlimit, JSON, exaktes Format (neues Objekt oder
   * die alte reine Liste der ersten Seitenfassung), Feld- und Limitprüfung
   * und vollständige Hash-Neuberechnung. Wirft bei jedem Fehler; der
   * Aufrufer übernimmt die Kette nur bei Erfolg, also nie teilweise.
   */
  async function importChain(text, hashText) {
    if (typeof text !== "string") throw new Error("Import ist kein Text.");
    if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) {
      throw new Error("Importdatei ist größer als 1 MiB.");
    }
    var data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error("Importdatei ist kein gültiges JSON.");
    }
    var entries;
    if (Array.isArray(data)) {
      entries = data; // Export der ersten Seitenfassung
    } else if (isPlainObject(data)) {
      exactKeys(data, ["format", "version", "entries"], "Import");
      if (data.format !== CHAIN_FORMAT || data.version !== CHAIN_VERSION) {
        throw new Error("Unbekanntes Kettenformat oder unbekannte Version.");
      }
      entries = data.entries;
    } else {
      throw new Error("Import ist weder Kettenobjekt noch Liste.");
    }
    var chain = validateChainShape(entries);
    var result = await verifyChain(chain, hashText);
    if (!result.ok) {
      throw new Error("Kette gebrochen bei Eintrag " + result.brokenAt + ": " + result.reason + ". Nichts übernommen.");
    }
    return chain;
  }

  // ---- Registry -----------------------------------------------------------
  var REGISTRY_FIELDS = ["id", "name", "type", "ring", "domain", "status", "source"];
  var MAX_REGISTRY_ENTRIES = 5000;

  /*
   * Nimmt nur die sieben öffentlichen Felder entgegen; alles andere aus der
   * JSON-Datei (etwa evidence/possible_match) wird nicht in die Anzeige
   * übernommen. Doppelte IDs und fehlende Felder sind ein Fehler.
   */
  function parseRegistry(data) {
    if (!isPlainObject(data) || !Array.isArray(data.entries)) {
      throw new Error("Registry-JSON hat keine entries-Liste.");
    }
    if (data.entries.length > MAX_REGISTRY_ENTRIES) {
      throw new Error("Registry hat mehr als " + MAX_REGISTRY_ENTRIES + " Einträge.");
    }
    var seen = Object.create(null);
    return data.entries.map(function (raw, i) {
      if (!isPlainObject(raw)) throw new Error("Registry-Eintrag " + i + ": kein Objekt.");
      var entry = {};
      REGISTRY_FIELDS.forEach(function (field) {
        if (typeof raw[field] !== "string" || raw[field] === "") {
          throw new Error("Registry-Eintrag " + i + ": Feld " + field + " fehlt.");
        }
        entry[field] = raw[field];
      });
      if (seen[entry.id]) throw new Error("Registry: doppelte ID " + entry.id + ".");
      seen[entry.id] = true;
      return entry;
    });
  }

  function fold(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /*
   * Suche über alle sieben Felder (Groß-/Kleinschreibung und Akzente egal),
   * dazu exakte Filter für type/status/ring/source. Leere Werte = kein Filter.
   */
  function filterRegistry(entries, criteria) {
    var c = criteria || {};
    var query = fold((c.query || "").trim());
    return entries.filter(function (entry) {
      for (var i = 0; i < ["type", "status", "ring", "source"].length; i++) {
        var field = ["type", "status", "ring", "source"][i];
        if (c[field] && entry[field] !== c[field]) return false;
      }
      if (!query) return true;
      return REGISTRY_FIELDS.some(function (field) { return fold(entry[field]).indexOf(query) !== -1; });
    });
  }

  function registryValues(entries, field) {
    var seen = Object.create(null);
    entries.forEach(function (e) { seen[e[field]] = true; });
    return Object.keys(seen).sort(function (a, b) {
      return a.localeCompare(b, "de", { numeric: true });
    });
  }

  // ---- Dashboard: echte Aggregation --------------------------------------
  function countBy(entries, field) {
    var counts = Object.create(null);
    entries.forEach(function (e) { counts[e[field]] = (counts[e[field]] || 0) + 1; });
    return Object.keys(counts).sort(function (a,b){return a.localeCompare(b,"de",{numeric:true});})
      .map(function (k) { return { label:k, value:counts[k] }; });
  }
  function aggregateRegistry(entries) {
    return { total:entries.length, status:countBy(entries,"status"), type:countBy(entries,"type"),
      ring:countBy(entries,"ring"), source:countBy(entries,"source") };
  }

  // ---- Neutraler Zinsrechner (einfache Zinsen, Actual/365) ---------------
  function daysBetween(start, end) {
    var a=Date.parse(start+"T00:00:00Z"), b=Date.parse(end+"T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||isNaN(a)||isNaN(b))
      throw new Error("Datum muss JJJJ-MM-TT sein.");
    if (new Date(a).toISOString().slice(0,10)!==start||new Date(b).toISOString().slice(0,10)!==end)
      throw new Error("Ungültiges Kalenderdatum.");
    var d=Math.round((b-a)/86400000);
    if (d<0) throw new Error("Ende darf nicht vor dem Start liegen.");
    return d;
  }
  function calculateInterest(amount, ratePercent, days) {
    [amount,ratePercent,days].forEach(function(v){ if(typeof v!=="number"||!isFinite(v)) throw new Error("Bitte gültige Zahlen eingeben."); });
    if (amount<0||ratePercent<0||days<0||!Number.isInteger(days)) throw new Error("Betrag, Satz und ganze Tage dürfen nicht negativ sein.");
    var daily=amount*ratePercent/100/365, total=daily*days;
    return {amount:amount,ratePercent:ratePercent,days:days,daily:daily,interest:total,sum:amount+total,
      formula:"Betrag × Satz/100 × Tage/365 (einfache Zinsen, Actual/365)"};
  }

  // ---- Text-Formscan: nur Zählungen und Hinweise, keine Treffertexte ------
  function shannonEntropy(text) {
    if (!text) return 0;
    var c=Object.create(null); for (var i=0;i<text.length;i++) c[text[i]]=(c[text[i]]||0)+1;
    return Object.keys(c).reduce(function(h,k){var p=c[k]/text.length;return h-p*Math.log2(p);},0);
  }
  function scanTextForm(text) {
    if (typeof text!=="string"||!text.trim()) throw new Error("Bitte Text eingeben.");
    if (text.length>200000) throw new Error("Text ist länger als 200000 Zeichen.");
    var count=function(re){var m=text.match(re);return m?m.length:0;};
    var pageComplete=count(/\bSeite\s+\d+\s+von\s+\d+\b/gi);
    var pageAll=count(/\bSeite\s+\d+\b/gi);
    var r={characters:text.length,words:(text.trim().match(/\S+/g)||[]).length,
      lines:text.split(/\r\n|\r|\n/).length,entropy:shannonEntropy(text),
      dates:count(/\b\d{1,2}\.\d{1,2}\.\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g),
      referencePatterns:count(/\b(?:AZ|Aktenzeichen|Zeichen|Ref\.?)\s*[:.-]?\s*[A-Z0-9][A-Z0-9\/-]{2,}\b/gi),
      pageComplete:pageComplete,pageIncomplete:Math.max(0,pageAll-pageComplete),
      signatureWords:count(/\b(?:Unterschrift|signiert|Signatur)\b/gi),
      headings:count(/^\s*(?:#{1,6}\s+|[A-ZÄÖÜ][A-ZÄÖÜ0-9 ,:;\/-]{5,}$)/gm),hints:[]};
    if(r.pageIncomplete) r.hints.push("Seitenangabe ohne Gesamtzahl gefunden – am Original prüfen.");
    if(!r.dates) r.hints.push("Kein Datumsmuster gefunden.");
    if(!r.referencePatterns) r.hints.push("Kein generisches Zeichen-/Referenzmuster gefunden.");
    if(!r.signatureWords) r.hints.push("Kein Unterschrift-/Signaturwort im Text; das sagt nichts über ein Bild oder eine echte Signatur.");
    if(r.entropy<3.5) r.hints.push("Niedrige Zeichen-Entropie kann auf Wiederholung oder Schablone deuten, beweist aber nichts.");
    if(!r.hints.length) r.hints.push("Keine der einfachen Formauffälligkeiten gefunden.");
    return r;
  }

  // ---- XML-Syntax (kleiner Stack-Parser, kein Schema) ---------------------
  function checkXml(text) {
    if(typeof text!=="string"||!text.trim()) return {ok:false,error:"Bitte XML eingeben.",elements:0,root:""};
    if(text.length>200000) return {ok:false,error:"XML ist länger als 200000 Zeichen.",elements:0,root:""};
    var s=text.replace(/^\uFEFF/,""), stack=[], elements=0, root="", roots=0, i=0;
    function fail(m){return {ok:false,error:m,elements:elements,root:root};}
    while(i<s.length){
      var lt=s.indexOf("<",i);
      if(lt<0){ if(s.slice(i).trim()&&!stack.length) return fail("Text außerhalb des Wurzelelements."); break; }
      if(s.slice(i,lt).trim()&&!stack.length) return fail("Text außerhalb des Wurzelelements.");
      if(s.startsWith("<!--",lt)){var e=s.indexOf("-->",lt+4); if(e<0)return fail("Kommentar nicht geschlossen."); i=e+3; continue;}
      if(s.startsWith("<![CDATA[",lt)){if(!stack.length)return fail("CDATA außerhalb der Wurzel."); var ce=s.indexOf("]]>",lt+9); if(ce<0)return fail("CDATA nicht geschlossen."); i=ce+3; continue;}
      if(s.startsWith("<?",lt)){var pe=s.indexOf("?>",lt+2); if(pe<0)return fail("Verarbeitungsanweisung nicht geschlossen."); i=pe+2; continue;}
      if(s.startsWith("<!",lt)) return fail("DOCTYPE/Deklarationen werden hier nicht geprüft.");
      var gt=-1,q=""; for(var j=lt+1;j<s.length;j++){var ch=s[j]; if(q){if(ch===q)q="";}else if(ch==='"'||ch==="'")q=ch;else if(ch===">"){gt=j;break;}}
      if(gt<0) return fail("Tag nicht geschlossen oder Anführungszeichen offen.");
      var inside=s.slice(lt+1,gt).trim();
      if(inside.startsWith("/")){
        var close=inside.slice(1).trim();
        if(!/^[A-Za-z_][\w:.-]*$/.test(close)) return fail("Ungültiges Schließtag.");
        if(stack.pop()!==close) return fail("Schließtag passt nicht zum geöffneten Element.");
      } else {
        var self=/\/$/.test(inside); if(self) inside=inside.slice(0,-1).trim();
        var m=inside.match(/^([A-Za-z_][\w:.-]*)((?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*$/);
        if(!m) return fail("Ungültiges Element oder Attribut.");
        elements++; if(!stack.length){roots++;root=m[1]; if(roots>1)return fail("Mehr als ein Wurzelelement.");}
        if(!self) stack.push(m[1]);
      }
      i=gt+1;
    }
    if(stack.length) return fail("Nicht geschlossene Elemente: "+stack.join(", "));
    if(!roots) return fail("Kein Wurzelelement.");
    return {ok:true,error:"",elements:elements,root:root};
  }

  // ---- Merkle-Baum ---------------------------------------------------------
  async function buildMerkle(texts, hashText) {
    if(!Array.isArray(texts)||!texts.length||texts.length>256) throw new Error("1 bis 256 Einträge nötig.");
    texts.forEach(function(t){if(typeof t!=="string"||!t||t.length>5000)throw new Error("Ungültiger Merkle-Eintrag.");});
    var level=[]; for(var i=0;i<texts.length;i++) level.push(await hashText(texts[i]));
    var levels=[level];
    while(level.length>1){var next=[]; for(var j=0;j<level.length;j+=2) next.push(await hashText(level[j]+(level[j+1]||level[j]))); levels.push(next); level=next;}
    return {levels:levels,root:level[0],count:texts.length};
  }
  async function verifyMerkle(texts, root, hashText) {
    return (await buildMerkle(texts,hashText)).root===root;
  }


  function parseExpandedStatus(data) {
    if (!isPlainObject(data) || data.schema !== "b6.status_erweitert.v1" ||
        !isPlainObject(data.registry) || !isPlainObject(data.erweiterung) ||
        !Array.isArray(data.erweiterung.komponenten)) throw new Error("Generierte Statusquelle ungültig.");
    if (data.erweiterung.belegte_komponenten !== data.erweiterung.komponenten.filter(function(c){return c.status==="real";}).length)
      throw new Error("Komponentenzahl passt nicht zur Evidenz.");
    return data;
  }

  // Dokumenten-Pruefung: reine Heuristik auf dem uebergebenen Text.
  // Kein Netzwerk, keine Speicherung, keine Rechtsberatung.

  // --- Forensische Tiefenpruefung: generische Regeln, kein Fallbezug ---
  // Zeilenumbrueche (inkl. Silbentrennung) vor der Erkennung normalisieren,
  // damit Treffer ueber Zeilengrenzen hinweg gefunden werden.
  function normalisiereZeilenumbrueche(t) {
    return String(t == null ? '' : t)
      .replace(/\u00a0/g, ' ')
      .replace(/\u00ad/g, '')
      .replace(/([a-z\u00e4\u00f6\u00fc\u00df])-\r?\n(?=[a-z\u00e4\u00f6\u00fc\u00df])/g, '$1')
      .replace(/\s*\r?\n\s*/g, ' ')
      .replace(/[ \t]{2,}/g, ' ');
  }

  // Liefert Befunde {stufe: CRITICAL|WARN|INFO, code, meldung}.
  // Nur generische Formmerkmale, keine Aktenzeichen oder Personennamen.
  function forensikPruefung(text) {
    var t = String(text == null ? '' : text);
    var flach = normalisiereZeilenumbrueche(t);
    var zeilen = t.split(/\r?\n/);
    var befunde = [];
    function melde(stufe, code, meldung) {
      befunde.push({ stufe: stufe, code: code, meldung: meldung });
    }
    if (/Straf\s*3[.,]31/.test(flach)) {
      melde('WARN', 'VORDRUCK_STRAF_3_31', 'Vordruck-Kennung „Straf 3.31“ erkannt – Formularherkunft und Aktualität prüfen.');
    }
    if (/08[.,]85\s*[-–]?\s*ADV/i.test(flach)) {
      melde('WARN', 'VORDRUCK_08_85_ADV', 'Vordruck-Kennung „08.85-ADV“ erkannt – Formularherkunft und Aktualität prüfen.');
    }
    var richtertitel = /(Richterin|Richter)\s+(am|beim)\s+(Amtsgericht|Landgericht|Oberlandesgericht|Verwaltungsgericht|Oberverwaltungsgericht|Bundesgerichtshof|Bundesverwaltungsgericht|Arbeitsgericht|Sozialgericht|Finanzgericht)/.test(flach)
      || zeilen.some(function (z) {
        return /(Richterin|Richter)(\s+(am|beim|des|der)\s+\S+)?\s*$/.test(z.trim())
          || /^(Vorsitzende|Vorsitzender)\b/.test(z.trim());
      });
    if (richtertitel && !/\bgez\.|gezeichnet/i.test(flach)) {
      melde('CRITICAL', 'RICHTERTITEL_OHNE_GEZ', 'Richtertitel ohne „gez.“-Vermerk – Unterschrifts-/Beglaubigungsvermerk fehlt oder ist nicht ausgewiesen.');
    }
    var ausgefertigt = /ausgefertigt/i.exec(flach);
    if (ausgefertigt) {
      var umfeld = flach.slice(Math.max(0, ausgefertigt.index - 80), ausgefertigt.index + 160);
      var datum = /\b\d{1,2}\.\s*\d{1,2}\.\s*\d{2,4}\b|\b\d{1,2}\.\s*(Januar|Februar|März|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+\d{4}\b/;
      if (!datum.test(umfeld)) {
        melde('CRITICAL', 'AUSGEFERTIGT_OHNE_DATUM', '„Ausgefertigt“ ohne Datum im Umfeld – Ausfertigungsdatum fehlt oder ist nicht ausgewiesen.');
      }
    }
    if (/\bSeite\s*1\b(?!\s*(?:von|\/)\s*\d)/.test(flach)) {
      melde('WARN', 'SEITE_1_OHNE_GESAMTZAHL', '„Seite 1“ ohne Gesamtseitenzahl („von X“) – Vollständigkeit der Seitenfolge nicht belegt.');
    }
    var telefaxLeer = zeilen.some(function (z, i) {
      if (!/^\s*(Telefax|Fax)\s*:\s*$/.test(z)) return false;
      var naechste = (zeilen[i + 1] || '').trim();
      return !/^[+\d][\d\s\/()-]{4,}$/.test(naechste);
    });
    if (telefaxLeer) {
      melde('WARN', 'TELEFAX_ZEILE_LEER', 'Leere Telefax-Zeile – Feld im Briefkopf nicht ausgefüllt.');
    }
    if (/\bg\s+e\s+g\s+e\s+n\b/i.test(flach)) {
      melde('INFO', 'SPERRSCHRIFT_GEGEN', 'Sperrschrift „g e g e n“ erkannt – typografisches Merkmal, Herkunft bzw. Texterkennung prüfen.');
    }
    var floskeln = ['vermutlich', 'mutmaßlich', 'offenbar', 'anscheinend',
      'dürfte', 'könnte', 'möglicherweise', 'soweit ersichtlich', 'nach Aktenlage',
      'es ist davon auszugehen', 'liegt nahe', 'spricht dafür', 'in der Regel', 'grundsätzlich'];
    var gefundenFloskeln = floskeln.filter(function (f) {
      return new RegExp('\\b' + f.replace(/ /g, '\\s+') + '\\b', 'i').test(flach);
    });
    if (gefundenFloskeln.length >= 3) {
      melde('WARN', 'VERMUTUNGS_KASKADE', 'Vermutungs-Kaskade: ' + gefundenFloskeln.length +
        ' Vermutungs-Floskeln (' + gefundenFloskeln.join(', ') + ') – Tatsachengrundlage prüfen.');
    }
    if (/\bNull[-\s]?Befund\b|kein(?:e|en|er|em)?\s+(Befund|Feststellungen|Anhaltspunkte)\b/i.test(flach)) {
      melde('INFO', 'NULL_BEFUND', 'Null-Befund vermerkt (kein Befund / keine Feststellungen) – Grundlage dieser Feststellung prüfen.');
    }
    if (/\bqeS\s*[:\-]?\s*NEIN\b/.test(flach)
        || /qualifizierte\s+elektronische\s+Signatur[^.]{0,60}\b(nein|fehlt|nicht vorhanden|nicht ausgewiesen)\b/i.test(flach)) {
      melde('CRITICAL', 'QES_NEIN', 'qeS: NEIN – keine qualifizierte elektronische Signatur ausgewiesen.');
    }
    if (!befunde.length) {
      melde('INFO', 'NULL_BEFUND', 'Null-Befund: keine forensischen Auffälligkeiten nach den generischen Regeln gefunden.');
    }
    var rang = { CRITICAL: 0, WARN: 1, INFO: 2 };
    befunde.sort(function (a, b) { return rang[a.stufe] - rang[b.stufe]; });
    return befunde;
  }

  function pruefeDokument(text) {
    var t = String(text == null ? '' : text);
    var tFlach = normalisiereZeilenumbrueche(t);
    var punkte = [
      { name: 'Aktenzeichen', gefunden: /(aktenzeichen|geschäftszeichen|geschaeftszeichen|az\.|gesch\.-nr\.?|ref\.)\s*:?\s*\S+/i.test(t) || /\b\d+\s?[A-ZÄÖÜ]{1,4}\s?\d+\/\d{2,4}\b/.test(t) },
      { name: 'Datum', gefunden: /\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/.test(t) || /\b\d{1,2}\.\s*(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+\d{4}\b/i.test(t) || /\b\d{4}-\d{2}-\d{2}\b/.test(t) },
      { name: 'Gericht/Behörde', gefunden: /(gericht|staatsanwaltschaft|behörde|behoerde|ministerium|polizei|notar|finanzamt|arbeitsagentur|stadtverwaltung|landratsamt|bezirksamt|rathaus)/i.test(t) },
      { name: 'Rechtsgrundlage', gefunden: /(§|art\.\s*\d+|rechtsgrundlage|gemäß|gemaess|aufgrund\s+(von|des|der))/i.test(t) },
      { name: 'Rechtsbehelfsbelehrung', gefunden: /(rechtsbehelfsbelehrung|rechtsmittelbelehrung|widerspruch|berufung|beschwerde|einspruch|klage\s+erheben)/i.test(t) },
      { name: 'Unterschrift/Vermerk', gefunden: /(unterschrift|unterzeichnet|gez\.|gezeichnet|vermerk|dienstsiegel|siegel|beglaubigt|ausfertigung)/i.test(t) }
    ];
    var gefunden = punkte.filter(function (x) { return x.gefunden; }).length;
    var forensik = forensikPruefung(t);
    var forensikKritisch = forensik.filter(function (b) { return b.stufe === 'CRITICAL'; }).length;
    var woerter = t.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) || [];
    var satzTeile = t.split(/[.!?]+(?=\s|$)/).filter(function (x) { return /[\p{L}\p{N}]/u.test(x); });
    var saetze = woerter.length ? Math.max(1, satzTeile.length) : 0;
    var doppelt = [];
    for (var i = 1; i < woerter.length; i++) {
      if (woerter[i].toLowerCase() === woerter[i - 1].toLowerCase() && doppelt.indexOf(woerter[i].toLowerCase()) === -1) {
        doppelt.push(woerter[i].toLowerCase());
      }
    }
    var normTreffer = t.match(/(§§?|Art\.)\s*\d+[a-z]?(?:\s*[-–\/]\s*\d+[a-z]?)?(?:\s*,\s*\d+[a-z]?)*(?:\s+(?:Abs\.|Satz|Nr\.)\s*\d+[a-z]?)?(?:\s+(?:GG|BGB|ZPO|StPO|StGB|VwGO|VwVfG|HGB|AO|OWiG|BVerfGG|EMRK|AEUV|EUV|SGB(?:\s+[IVX]+)?))?/g) || [];
    var normen = [...new Set((tFlach.match(/(?:§§?|Art\.)\s*\d+[a-z]?(?:\s*(?:,|und|bis|[-\/])\s*\d+[a-z]?)*(?:\s+(?:Abs\.|Absatz|Satz|S\.|Nr\.|Nummer|lit\.|Buchst\.|Halbsatz|HS)\s*\d+[a-z]?)*(?:\s+(?:GG|BGB|ZPO|StPO|StGB|VwGO|VwVfG|HGB|AO|OWiG|BVerfGG|EMRK|AEUV|EUV|GVG|FamFG|ArbGG|SGG|InsO|SGB(?:\s+[IVX]+)?))?/g) || []).map(function (x) { return x.trim(); }))];
    normTreffer.forEach(function (n) {
      var sauber = n.replace(/\s+/g, ' ').trim();
      if (normen.indexOf(sauber) === -1) normen.push(sauber);
    });
    var urkundenrecht = [
      { norm: '§§ 415-419 ZPO', beschreibung: 'Beweiskraft öffentlicher und privater Urkunden', erwaehnt: /§§?\s*41[5-9]\b[^\n]{0,30}ZPO/.test(tFlach) || /§§\s*415\s*[-–]\s*419/.test(tFlach) },
      { norm: '§ 371a ZPO', beschreibung: 'Beweiskraft elektronischer Dokumente', erwaehnt: /§\s*371a\b/.test(tFlach) },
      { norm: '§§ 35, 105 StPO', beschreibung: 'Bekanntmachung von Entscheidungen und Durchsuchung', erwaehnt: /§§?\s*(35|105)\b[^\n]{0,30}StPO/.test(tFlach) || /§§\s*35\s*,\s*105/.test(tFlach) },
      { norm: '§§ 267, 271, 348 StGB', beschreibung: 'Urkundenfälschung, mittelbare Falschbeurkundung, Falschbeurkundung im Amt', erwaehnt: /§§?\s*(267|271|348)\b[^\n]{0,40}StGB/.test(tFlach) || /§§\s*267\s*,\s*271\s*,\s*348/.test(tFlach) },
      { norm: 'Art. 13, 103 GG', beschreibung: 'Unverletzlichkeit der Wohnung, rechtliches Gehör und Gesetzlichkeitsprinzip', erwaehnt: /Art\.\s*(13|103)\b[^\n]{0,30}GG/.test(tFlach) || /Art\.\s*13\s*,\s*103/.test(tFlach) }
    ];
    return {
      vollstaendigkeit: { punkte: punkte, gefunden: gefunden, gesamt: punkte.length, prozent: Math.round(gefunden / punkte.length * 100) },
      grammatik: {
        saetze: saetze,
        woerter: woerter.length,
        woerterProSatz: saetze ? Math.round(woerter.length / saetze * 10) / 10 : 0,
        doppelteWoerter: doppelt,
        doppelteLeerzeichen: (t.match(/ {2,}/g) || []).length
      },
      normen: normen,
      urkundenrecht: urkundenrecht,
      forensik: forensik,
      forensikKritisch: forensikKritisch
    };
  }

  return {
    parseExpandedStatus: parseExpandedStatus,
    pruefeDokument: pruefeDokument,
    forensikPruefung: forensikPruefung,
    normalisiereZeilenumbrueche: normalisiereZeilenumbrueche,
    POLICY_VERSION: POLICY_VERSION,
    POLICY_RULES: POLICY_RULES,
    evaluatePolicy: evaluatePolicy,
    CHAIN_FORMAT: CHAIN_FORMAT,
    CHAIN_VERSION: CHAIN_VERSION,
    GENESIS: GENESIS,
    MAX_CHAIN_ENTRIES: MAX_CHAIN_ENTRIES,
    MAX_ENTRY_TEXT: MAX_ENTRY_TEXT,
    MAX_IMPORT_BYTES: MAX_IMPORT_BYTES,
    createEntry: createEntry,
    verifyChain: verifyChain,
    exportChain: exportChain,
    importChain: importChain,
    REGISTRY_FIELDS: REGISTRY_FIELDS,
    parseRegistry: parseRegistry,
    filterRegistry: filterRegistry,
    registryValues: registryValues,
    countBy: countBy, aggregateRegistry: aggregateRegistry,
    daysBetween: daysBetween, calculateInterest: calculateInterest,
    shannonEntropy: shannonEntropy, scanTextForm: scanTextForm,
    checkXml: checkXml, buildMerkle: buildMerkle, verifyMerkle: verifyMerkle
  };
});
