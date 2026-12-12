"use strict";

/*
 * Browser-Anbindung der Werkzeuge. Daten werden nur per textContent/DOM
 * eingesetzt, nie als HTML. Kein Tracking, keine Speicherung, kein Versand:
 * der einzige Netzwerkzugriff ist das Same-Origin-GET der öffentlichen
 * Registry-JSON. Dateien (Hash, Ketten-Import) werden nur lokal gelesen.
 */
(function () {
  var L = window.B6Logik;
  function $(id) { return document.getElementById(id); }

  function hex(buffer) {
    return Array.from(new Uint8Array(buffer), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  async function sha256Bytes(data) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error("Web Crypto ist in diesem Browser oder Kontext nicht verfügbar.");
    }
    return hex(await crypto.subtle.digest("SHA-256", data));
  }
  function sha256Text(text) {
    return sha256Bytes(new TextEncoder().encode(text));
  }
  function showError(el, err) {
    el.textContent = "Fehler: " + (err && err.message ? err.message : String(err));
  }

  // ---- SHA-256: Text und Datei -------------------------------------------
  $("ht").addEventListener("click", async function () {
    try { $("ot").textContent = await sha256Text($("t").value); }
    catch (e) { showError($("ot"), e); }
  });
  $("f").addEventListener("change", async function (e) {
    var file = e.target.files[0];
    if (!file) return;
    try {
      $("of").textContent = file.name + " · " + file.size + " Bytes\n" +
        await sha256Bytes(await file.arrayBuffer());
    } catch (err) { showError($("of"), err); }
  });

  // ---- Policy: echte lokale Auswertung der fünf Regeln -------------------
  var select = $("p");
  L.POLICY_RULES.forEach(function (rule) {
    var o = document.createElement("option");
    o.value = rule.action;
    o.textContent = rule.action;
    select.append(o);
  });
  function runPolicy() {
    try {
      var d = L.evaluatePolicy($("pa").value);
      var lines = [
        d.effect.toUpperCase() + "  ·  " + d.reason,
        "Aktion (exakt): " + d.action,
        d.ruleIds.length ? "Regel: " + d.ruleIds.join(", ") : "Keine Regel trifft zu — unbekannt ergibt review."
      ];
      d.descriptions.forEach(function (text) { lines.push(text); });
      $("op").textContent = lines.join("\n");
    } catch (e) { showError($("op"), e); }
  }
  select.addEventListener("change", function () {
    $("pa").value = select.value;
    runPolicy();
  });
  $("pc").addEventListener("click", runPolicy);
  $("pa").value = select.value;
  runPolicy();

  // ---- Sitzungs-Hashkette: Anhängen, Verify, Export, Import --------------
  var chain = [];
  function renderChain() {
    $("chain").textContent = chain.length
      ? chain.map(function (e, i) {
          return "#" + i + "  " + e.text + "\n     " + e.hash.slice(0, 32) +
            "…  ← " + e.prev.slice(0, 16) + "…  ·  " + e.time;
        }).join("\n")
      : "Noch keine Einträge.";
  }
  $("add").addEventListener("click", async function () {
    try {
      var text = $("c").value.trim();
      chain.push(await L.createEntry(chain, text, new Date().toISOString(), sha256Text));
      $("c").value = "";
      renderChain();
      $("chain-status").textContent = "Eintrag " + (chain.length - 1) + " angehängt.";
    } catch (e) { showError($("chain-status"), e); }
  });
  $("ver").addEventListener("click", async function () {
    try {
      var r = await L.verifyChain(chain, sha256Text);
      $("chain-status").textContent = r.ok
        ? "Verify: Kette in dieser Sitzung konsistent (" + r.count + " Einträge, alle Hashes neu berechnet)."
        : "Verify: BRUCH bei Eintrag " + r.brokenAt + " — " + r.reason + ".";
    } catch (e) { showError($("chain-status"), e); }
  });
  $("exp").addEventListener("click", function () {
    var url = URL.createObjectURL(new Blob([L.exportChain(chain)], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "b6-hashkette.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
  $("imp").addEventListener("change", async function (e) {
    var file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > L.MAX_IMPORT_BYTES) throw new Error("Importdatei ist größer als 1 MiB.");
      // Erst vollständig validieren und Hashes neu berechnen, dann ersetzen:
      // bei einem Fehler bleibt die bisherige Kette unverändert.
      var imported = await L.importChain(await file.text(), sha256Text);
      chain = imported;
      renderChain();
      $("chain-status").textContent =
        "Import übernommen: " + chain.length + " Einträge, Kette vollständig neu berechnet und konsistent.";
    } catch (err) { showError($("chain-status"), err); }
  });
  renderChain();

  // ---- Registry: Same-Origin-GET, Suche und Filter ------------------------
  var PAGE = 30;
  var entries = [];
  var shown = PAGE;
  var typeLabels = { entity: "Entität", notebook: "Notebook" };

  function fillSelect(id, field, labels) {
    var el = $(id);
    L.registryValues(entries, field).forEach(function (value) {
      var o = document.createElement("option");
      o.value = value;
      o.textContent = (labels && labels[value]) || value;
      el.append(o);
    });
  }
  function criteria() {
    return {
      query: $("rq").value, type: $("rt").value, status: $("rs").value,
      ring: $("rr").value, source: $("rsrc").value
    };
  }
  function renderRegistry() {
    var hits = L.filterRegistry(entries, criteria());
    var body = $("registry-body");
    body.replaceChildren();
    hits.slice(0, shown).forEach(function (e) {
      var tr = document.createElement("tr");
      [e.id, e.name, typeLabels[e.type] || e.type, e.ring, e.domain, e.status, e.source]
        .forEach(function (value) {
          var td = document.createElement("td");
          td.textContent = value;
          tr.append(td);
        });
      body.append(tr);
    });
    $("registry-count").textContent = hits.length + " von " + entries.length +
      " Einträgen" + (hits.length > shown ? " · " + shown + " angezeigt" : "") +
      ". Dokumentiert oder geplant heißt nicht real: kein Eintrag ist hier als laufender Code belegt.";
    $("registry-more").hidden = hits.length <= shown;
  }
  ["rq", "rt", "rs", "rr", "rsrc"].forEach(function (id) {
    $(id).addEventListener("input", function () { shown = PAGE; renderRegistry(); });
  });
  $("registry-more").addEventListener("click", function () { shown += PAGE; renderRegistry(); });
  $("registry-reset").addEventListener("click", function () {
    ["rq", "rt", "rs", "rr", "rsrc"].forEach(function (id) { $(id).value = ""; });
    shown = PAGE;
    renderRegistry();
  });

  fetch("registry/clean_registry.json", { headers: { Accept: "application/json" } })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (data) {
      entries = L.parseRegistry(data);
      fillSelect("rt", "type", typeLabels);
      fillSelect("rs", "status");
      fillSelect("rr", "ring");
      fillSelect("rsrc", "source");
      renderRegistry();
    })
    .catch(function (e) {
      entries = [];
      $("registry-body").replaceChildren();
      $("registry-more").hidden = true;
      $("registry-count").textContent =
        "Registry konnte nicht geladen werden (" + (e.message || e) +
        "). Die übrigen Werkzeuge rechnen weiter lokal; die Daten liegen im Repository unter registry/clean_registry.json.";
    });
})();
