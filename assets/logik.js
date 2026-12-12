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

  return {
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
    registryValues: registryValues
  };
});
